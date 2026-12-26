import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';

export type AccountingDirection = 'income' | 'expense';
export type AccountingStatus = 'due' | 'paid' | 'void';
export type AccountingSource = 'order' | 'reservation' | 'manual' | 'expense';

export interface AccountingTransaction {
  id: string;
  transactionNumber: string;
  direction: AccountingDirection;
  source: AccountingSource;
  referenceId: string | null;
  orderId: string | null;
  orderType: string | null;
  reservationId: string | null;
  customerName: string | null;
  description: string;
  category: string;
  occurredAt: string;
  grossAmount: number;
  discountAmount: number;
  netAmount: number;
  paymentMethod: string;
  status: AccountingStatus;
  loyaltyPointsEarned: number;
  loyaltyPointsRedeemed: number;
  loyaltyRewardCost: number;
  loyaltyCustomerKey: string | null;
  receiptPath: string | null;
  notes: string;
  createdAt: string;
}

export interface AccountingSummary {
  income_total: number;
  expense_total: number;
  expense_paid: number;
  net_profit: number;
  receivables: number;
  payables: number;
  transaction_count: number;
  discount_total: number;
  loyalty_reward_cost: number;
  loyalty_points_earned: number;
  loyalty_points_redeemed: number;
  daily_income: number;
  weekly_income: number;
  monthly_income: number;
  daily_expenses: number;
  weekly_expenses: number;
  monthly_expenses: number;
  range_income: number;
  range_expenses: number;
}

export interface AccountingTransactionInput {
  direction: AccountingDirection;
  source: Exclude<AccountingSource, 'order'>;
  reservationId?: string;
  referenceId?: string;
  customerName?: string;
  description: string;
  category: string;
  occurredAt: string;
  grossAmount: number;
  discountAmount: number;
  paymentMethod: string;
  status: Exclude<AccountingStatus, 'void'>;
  receiptPath?: string;
  notes?: string;
}

export interface AccountingAuditEntry {
  id: number;
  transactionNumber: string | null;
  operation: 'INSERT' | 'UPDATE' | 'DELETE';
  occurredAt: string;
  oldData: Record<string, unknown> | null;
  newData: Record<string, unknown> | null;
}

const PAGE_SIZE = 1000;
const RECEIPT_BUCKET = 'accounting-receipts';
const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;
const RECEIPT_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

function requireSupabase() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('يلزم إعداد Supabase للوصول إلى النظام المحاسبي.');
  }
  return supabase;
}

function mapTransaction(row: Record<string, unknown>): AccountingTransaction {
  return {
    id: String(row.id),
    transactionNumber: String(row.transaction_number),
    direction: row.direction as AccountingDirection,
    source: row.source as AccountingSource,
    referenceId: row.reference_id ? String(row.reference_id) : null,
    orderId: row.order_id ? String(row.order_id) : null,
    orderType: row.order_type ? String(row.order_type) : null,
    reservationId: row.reservation_id ? String(row.reservation_id) : null,
    customerName: row.customer_name ? String(row.customer_name) : null,
    description: String(row.description),
    category: String(row.category),
    occurredAt: String(row.occurred_at),
    grossAmount: Number(row.gross_amount),
    discountAmount: Number(row.discount_amount),
    netAmount: Number(row.net_amount),
    paymentMethod: String(row.payment_method),
    status: row.status as AccountingStatus,
    loyaltyPointsEarned: Number(row.loyalty_points_earned ?? 0),
    loyaltyPointsRedeemed: Number(row.loyalty_points_redeemed ?? 0),
    loyaltyRewardCost: Number(row.loyalty_reward_cost ?? 0),
    loyaltyCustomerKey: row.loyalty_customer_key
      ? String(row.loyalty_customer_key)
      : null,
    receiptPath: row.receipt_path ? String(row.receipt_path) : null,
    notes: String(row.notes ?? ''),
    createdAt: String(row.created_at),
  };
}

function toDatabaseInput(input: AccountingTransactionInput) {
  const description = input.description.trim();
  if (!description) throw new Error('يرجى إدخال وصف العملية.');
  if (!Number.isFinite(input.grossAmount) || input.grossAmount < 0) {
    throw new Error('يرجى إدخال مبلغ صحيح.');
  }
  if (
    !Number.isFinite(input.discountAmount) ||
    input.discountAmount < 0 ||
    input.discountAmount > input.grossAmount
  ) {
    throw new Error('قيمة الخصم يجب ألا تتجاوز المبلغ الإجمالي.');
  }
  if (input.direction === 'expense' && input.discountAmount !== 0) {
    throw new Error('لا يمكن تطبيق خصم على المصروف.');
  }

  return {
    direction: input.direction,
    source: input.source,
    reference_id:
      input.source === 'reservation'
        ? input.reservationId ?? input.referenceId ?? null
        : null,
    reservation_id:
      input.source === 'reservation' ? input.reservationId ?? null : null,
    customer_name: input.customerName?.trim() || null,
    description,
    category: input.category,
    occurred_at: input.occurredAt,
    gross_amount: input.grossAmount,
    discount_amount: input.discountAmount,
    payment_method: input.paymentMethod,
    status: input.status,
    receipt_path: input.receiptPath ?? null,
    notes: input.notes?.trim() ?? '',
  };
}

function riyadhBoundary(date: string, exclusive = false): string {
  const parsed = new Date(`${date}T00:00:00+03:00`);
  if (exclusive) parsed.setUTCDate(parsed.getUTCDate() + 1);
  return parsed.toISOString();
}

export async function getAccountingTransactions(
  startDate: string,
  endDate: string
): Promise<AccountingTransaction[]> {
  const client = requireSupabase();
  const transactions: AccountingTransaction[] = [];

  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await client
      .from('accounting_transactions')
      .select('*')
      .gte('occurred_at', riyadhBoundary(startDate))
      .lt('occurred_at', riyadhBoundary(endDate, true))
      .order('occurred_at', { ascending: false })
      .range(offset, offset + PAGE_SIZE - 1);
    if (error) {
      console.error('Failed to load accounting transactions:', error);
      throw new Error('تعذّر تحميل السجل. تحقق من تشغيل ترحيل المحاسبة وصلاحية المدير في Supabase.');
    }

    if (!data) {
      throw new Error('تعذّر تحميل السجل المحاسبي.');
    }
    transactions.push(
      ...(data as Record<string, unknown>[]).map(mapTransaction)
    );
    if (data.length < PAGE_SIZE) break;
  }

  return transactions;
}

export async function getAccountingSummary(
  startDate: string,
  endDate: string
): Promise<AccountingSummary> {
  const { data, error } = await requireSupabase().rpc('get_accounting_summary', {
    p_start_date: startDate,
    p_end_date: endDate,
  });
  if (error || !data) {
    console.error('Failed to load accounting summary:', error);
    throw new Error('تعذّر تحميل الملخص. تحقق من تشغيل ترحيل المحاسبة ودالة get_accounting_summary في Supabase.');
  }
  return data as AccountingSummary;
}

export async function createAccountingTransaction(
  input: AccountingTransactionInput
): Promise<AccountingTransaction> {
  const { data, error } = await requireSupabase()
    .from('accounting_transactions')
    .insert(toDatabaseInput(input))
    .select('*')
    .single();
  if (error || !data) {
    console.error('Failed to create accounting transaction:', error);
    throw new Error('تعذّر تسجيل العملية المالية.');
  }
  return mapTransaction(data as Record<string, unknown>);
}

export async function updateAccountingTransaction(
  id: string,
  input: AccountingTransactionInput
): Promise<AccountingTransaction> {
  const { data, error } = await requireSupabase()
    .from('accounting_transactions')
    .update(toDatabaseInput(input))
    .eq('id', id)
    .in('source', ['reservation', 'manual', 'expense'])
    .select('*')
    .single();
  if (error || !data) {
    console.error('Failed to update accounting transaction:', error);
    throw new Error('تعذّر تعديل العملية المالية.');
  }
  return mapTransaction(data as Record<string, unknown>);
}

export async function setAccountingTransactionStatus(
  id: string,
  status: Exclude<AccountingStatus, 'void'>
): Promise<void> {
  const { data, error } = await requireSupabase()
    .from('accounting_transactions')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('status', 'due')
    .select('id')
    .maybeSingle();
  if (error || !data) {
    console.error('Failed to update accounting payment status:', error);
    throw new Error('تعذّر تحديث حالة السداد.');
  }
}

export async function voidAccountingExpense(id: string): Promise<void> {
  const { data, error } = await requireSupabase()
    .from('accounting_transactions')
    .update({ status: 'void', updated_at: new Date().toISOString() })
    .eq('id', id)
    .eq('direction', 'expense')
    .eq('source', 'expense')
    .neq('status', 'void')
    .select('id')
    .maybeSingle();
  if (error || !data) {
    console.error('Failed to void accounting expense:', error);
    throw new Error('تعذّر إلغاء المصروف.');
  }
}

export async function uploadAccountingReceipt(file: File): Promise<string> {
  if (!RECEIPT_TYPES.has(file.type)) {
    throw new Error('صيغة الفاتورة غير مدعومة. استخدم PDF أو JPG أو PNG أو WebP.');
  }
  if (file.size > MAX_RECEIPT_BYTES) {
    throw new Error('حجم الفاتورة يجب ألا يتجاوز 5 ميجابايت.');
  }

  const extension = file.name.split('.').pop()?.replace(/[^a-zA-Z0-9]/g, '') || 'file';
  const path = `${crypto.randomUUID()}.${extension}`;
  const { error } = await requireSupabase()
    .storage.from(RECEIPT_BUCKET)
    .upload(path, file, { upsert: false, contentType: file.type });
  if (error) {
    console.error('Failed to upload accounting receipt:', error);
    throw new Error('تعذّر رفع صورة الفاتورة.');
  }
  return path;
}

export async function deleteAccountingReceipt(path: string): Promise<void> {
  const { error } = await requireSupabase()
    .storage.from(RECEIPT_BUCKET)
    .remove([path]);
  if (error) {
    console.error('Failed to remove accounting receipt:', error);
    throw new Error('تعذّر حذف ملف الفاتورة.');
  }
}

export async function getAccountingReceiptUrl(path: string): Promise<string> {
  const { data, error } = await requireSupabase()
    .storage.from(RECEIPT_BUCKET)
    .createSignedUrl(path, 300);
  if (error || !data) {
    console.error('Failed to create accounting receipt URL:', error);
    throw new Error('تعذّر فتح صورة الفاتورة.');
  }
  return data.signedUrl;
}

export async function getAccountingAudit(
  transactionId: string
): Promise<AccountingAuditEntry[]> {
  const { data, error } = await requireSupabase()
    .from('accounting_audit_log')
    .select('*')
    .eq('transaction_id', transactionId)
    .order('occurred_at', { ascending: false });
  if (error) {
    console.error('Failed to load accounting audit history:', error);
    throw new Error('تعذّر تحميل سجل التدقيق.');
  }
  return (data as Record<string, unknown>[]).map((row) => ({
    id: Number(row.id),
    transactionNumber: row.transaction_number
      ? String(row.transaction_number)
      : null,
    operation: row.operation as AccountingAuditEntry['operation'],
    occurredAt: String(row.occurred_at),
    oldData: (row.old_data as Record<string, unknown> | null) ?? null,
    newData: (row.new_data as Record<string, unknown> | null) ?? null,
  }));
}
