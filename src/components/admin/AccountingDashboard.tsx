import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  Clock3,
  Download,
  FileClock,
  FileText,
  Pencil,
  Plus,
  Printer,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
  X,
} from 'lucide-react';
import {
  createAccountingTransaction,
  deleteAccountingReceipt,
  getAccountingAudit,
  getAccountingReceiptUrl,
  getAccountingSummary,
  getAccountingTransactions,
  setAccountingTransactionStatus,
  updateAccountingTransaction,
  uploadAccountingReceipt,
  voidAccountingExpense,
  type AccountingAuditEntry,
  type AccountingDirection,
  type AccountingStatus,
  type AccountingSummary,
  type AccountingTransaction,
  type AccountingTransactionInput,
} from '../../api/accountingService';
import { CURRENCY_LABEL } from '../../data/menu';
import type { ReservationRecord } from '../../types';

interface AccountingDashboardProps {
  reservations: ReservationRecord[];
}

type IncomeSource = 'reservation' | 'manual';

const EXPENSE_CATEGORIES = [
  ['salary', 'رواتب'],
  ['purchases', 'مشتريات'],
  ['rent', 'إيجار'],
  ['utilities', 'كهرباء ومياه'],
  ['maintenance', 'صيانة'],
  ['raw_materials', 'مواد أولية'],
  ['marketing', 'تسويق'],
  ['transport', 'نقل وتوصيل'],
  ['other', 'أخرى'],
] as const;

const CATEGORY_LABELS: Record<string, string> = {
  food_order: 'طلبات المنيو',
  salary: 'رواتب',
  purchases: 'مشتريات',
  rent: 'إيجار',
  utilities: 'كهرباء ومياه',
  maintenance: 'صيانة',
  raw_materials: 'مواد أولية',
  marketing: 'تسويق',
  transport: 'نقل وتوصيل',
  other: 'أخرى',
};

const PAYMENT_LABELS: Record<string, string> = {
  cash: 'نقداً',
  card: 'بطاقة',
  bank_transfer: 'تحويل بنكي',
  other: 'أخرى',
};

const STATUS_LABELS: Record<AccountingStatus, string> = {
  paid: 'مدفوع',
  due: 'مستحق',
  void: 'ملغي',
};

function riyadhDate(): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Riyadh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function initialStartDate(): string {
  return `${riyadhDate().slice(0, 7)}-01`;
}

function localDateTimeValue(isoDate: string): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Riyadh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date(isoDate));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((entry) => entry.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}T${part('hour')}:${part('minute')}`;
}

function currentLocalDateTimeValue(): string {
  return localDateTimeValue(new Date().toISOString());
}

function riyadhDateTimeToIso(value: string): string {
  return new Date(`${value}:00+03:00`).toISOString();
}

function formatRiyadhDateTime(value: string): string {
  return new Intl.DateTimeFormat('ar-SA', {
    timeZone: 'Asia/Riyadh',
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(new Date(value));
}

function formatMoney(value: number): string {
  return `${new Intl.NumberFormat('ar-SA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)} ${CURRENCY_LABEL}`;
}

function sourceLabel(source: AccountingTransaction['source']): string {
  if (source === 'order') return 'طلب';
  if (source === 'reservation') return 'حجز';
  if (source === 'expense') return 'مصروف';
  return 'إيراد يدوي';
}

function orderTypeLabel(orderType: string | null): string {
  if (orderType === 'dine-in') return 'داخل الكافيه';
  if (orderType === 'pickup') return 'استلام';
  if (orderType === 'delivery') return 'توصيل';
  return 'غير محدد';
}

function csvCell(value: string | number): string {
  let text = String(value);
  if (/^[\s]*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

function downloadCsv(transactions: AccountingTransaction[]) {
  const rows = [
    [
      'رقم العملية',
      'التاريخ',
      'النوع',
      'المصدر',
      'قناة الطلب',
      'الوصف',
      'التصنيف',
      'الإجمالي',
      'الخصم',
      'الصافي',
      'طريقة الدفع',
      'الحالة',
      'العميل',
    ],
    ...transactions.map((transaction) => [
      transaction.transactionNumber,
      formatRiyadhDateTime(transaction.occurredAt),
      transaction.direction === 'income' ? 'إيراد' : 'مصروف',
      sourceLabel(transaction.source),
      orderTypeLabel(transaction.orderType),
      transaction.description,
      CATEGORY_LABELS[transaction.category] ?? transaction.category,
      transaction.grossAmount,
      transaction.discountAmount,
      transaction.netAmount,
      PAYMENT_LABELS[transaction.paymentMethod] ?? transaction.paymentMethod,
      STATUS_LABELS[transaction.status],
      transaction.customerName ?? '',
    ]),
  ];
  const csv = `\uFEFF${rows.map((row) => row.map(csvCell).join(',')).join('\r\n')}`;
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `go-stay-accounting-${riyadhDate()}.csv`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function SummaryCard({
  title,
  value,
  icon: Icon,
  tone = 'text-[#2E1B12]',
}: {
  title: string;
  value: string;
  icon: typeof Wallet;
  tone?: string;
}) {
  return (
    <div className="rounded-2xl border border-[#3B2318]/10 bg-[#FAF6F0] p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-[#7D5838]">{title}</p>
        <Icon className={`h-4 w-4 shrink-0 ${tone}`} />
      </div>
      <p className={`mt-2 font-display text-lg font-extrabold tabular-nums ${tone}`}>
        {value}
      </p>
    </div>
  );
}

export function AccountingDashboard({
  reservations,
}: AccountingDashboardProps) {
  const [startDate, setStartDate] = useState(initialStartDate);
  const [endDate, setEndDate] = useState(riyadhDate);
  const [transactions, setTransactions] = useState<AccountingTransaction[]>([]);
  const [summary, setSummary] = useState<AccountingSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [search, setSearch] = useState('');
  const [directionFilter, setDirectionFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editing, setEditing] = useState<AccountingTransaction | null>(null);
  const [formBusy, setFormBusy] = useState(false);
  const [formError, setFormError] = useState('');
  const [auditTransactionId, setAuditTransactionId] = useState<string | null>(null);
  const [auditEntries, setAuditEntries] = useState<AccountingAuditEntry[]>([]);
  const [auditError, setAuditError] = useState('');

  const [direction, setDirection] = useState<AccountingDirection>('expense');
  const [incomeSource, setIncomeSource] = useState<IncomeSource>('manual');
  const [reservationId, setReservationId] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>('other');
  const [occurredAt, setOccurredAt] = useState(currentLocalDateTimeValue);
  const [grossAmount, setGrossAmount] = useState('');
  const [discountAmount, setDiscountAmount] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [paymentStatus, setPaymentStatus] = useState<'paid' | 'due'>('paid');
  const [customerName, setCustomerName] = useState('');
  const [notes, setNotes] = useState('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [clearReceipt, setClearReceipt] = useState(false);

  const refresh = async () => {
    if (!startDate || !endDate || startDate > endDate) {
      setLoadError('يرجى اختيار فترة زمنية صحيحة.');
      setLoading(false);
      return;
    }

    setLoading(true);
    setLoadError('');
    try {
      const [loadedTransactions, loadedSummary] = await Promise.all([
        getAccountingTransactions(startDate, endDate),
        getAccountingSummary(startDate, endDate),
      ]);
      setTransactions(loadedTransactions);
      setSummary(loadedSummary);
    } catch (error) {
      setLoadError(
        error instanceof Error ? error.message : 'تعذّر تحميل البيانات المحاسبية.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
  }, [startDate, endDate]);

  const visibleTransactions = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return transactions.filter((transaction) => {
      if (directionFilter !== 'all' && transaction.direction !== directionFilter) {
        return false;
      }
      if (statusFilter !== 'all' && transaction.status !== statusFilter) {
        return false;
      }
      if (!query) return true;
      return [
        transaction.transactionNumber,
        transaction.description,
        transaction.customerName ?? '',
        CATEGORY_LABELS[transaction.category] ?? transaction.category,
      ].some((value) => value.toLocaleLowerCase().includes(query));
    });
  }, [transactions, search, directionFilter, statusFilter]);

  const chartValues = summary
    ? [
        { label: 'اليوم', income: summary.daily_income, expenses: summary.daily_expenses },
        { label: 'الأسبوع', income: summary.weekly_income, expenses: summary.weekly_expenses },
        { label: 'الشهر', income: summary.monthly_income, expenses: summary.monthly_expenses },
      ]
    : [];
  const chartMaximum = Math.max(
    1,
    ...chartValues.flatMap((item) => [item.income, item.expenses])
  );
  const paymentBreakdown = useMemo(() => {
    const totals = new Map<string, number>();
    for (const transaction of transactions) {
      if (transaction.direction !== 'income' || transaction.status !== 'paid') {
        continue;
      }
      totals.set(
        transaction.paymentMethod,
        (totals.get(transaction.paymentMethod) ?? 0) + transaction.netAmount
      );
    }
    return [...totals.entries()].sort((a, b) => b[1] - a[1]);
  }, [transactions]);
  const orderChannelBreakdown = useMemo(() => {
    const totals = new Map<string, number>();
    for (const transaction of transactions) {
      if (
        transaction.source !== 'order' ||
        transaction.status !== 'paid' ||
        !transaction.orderType
      ) {
        continue;
      }
      totals.set(
        transaction.orderType,
        (totals.get(transaction.orderType) ?? 0) + transaction.netAmount
      );
    }
    return [...totals.entries()].sort((a, b) => b[1] - a[1]);
  }, [transactions]);

  const openNewForm = () => {
    setEditing(null);
    setDirection('expense');
    setIncomeSource('manual');
    setReservationId('');
    setDescription('');
    setCategory('other');
    setOccurredAt(currentLocalDateTimeValue());
    setGrossAmount('');
    setDiscountAmount('0');
    setPaymentMethod('cash');
    setPaymentStatus('paid');
    setCustomerName('');
    setNotes('');
    setReceiptFile(null);
    setClearReceipt(false);
    setFormError('');
    setIsFormOpen(true);
  };

  const openEditForm = (transaction: AccountingTransaction) => {
    setEditing(transaction);
    setDirection(transaction.direction);
    setIncomeSource(transaction.source === 'reservation' ? 'reservation' : 'manual');
    setReservationId(transaction.reservationId ?? '');
    setDescription(transaction.description);
    setCategory(transaction.category);
    setOccurredAt(localDateTimeValue(transaction.occurredAt));
    setGrossAmount(String(transaction.grossAmount));
    setDiscountAmount(String(transaction.discountAmount));
    setPaymentMethod(transaction.paymentMethod);
    setPaymentStatus(transaction.status === 'due' ? 'due' : 'paid');
    setCustomerName(transaction.customerName ?? '');
    setNotes(transaction.notes);
    setReceiptFile(null);
    setClearReceipt(false);
    setFormError('');
    setIsFormOpen(true);
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    setFormError('');
    if (direction === 'income' && incomeSource === 'reservation' && !reservationId) {
      setFormError('اختر الحجز المرتبط بالإيراد.');
      return;
    }

    setFormBusy(true);
    setFeedback('');
    let uploadedPath: string | undefined;
    try {
      if (receiptFile) uploadedPath = await uploadAccountingReceipt(receiptFile);

      const selectedReservation = reservations.find(
        (reservation) => reservation.id === reservationId
      );
      const input: AccountingTransactionInput = {
        direction,
        source: direction === 'expense'
          ? 'expense'
          : incomeSource,
        referenceId: editing?.referenceId ?? undefined,
        reservationId:
          direction === 'income' && incomeSource === 'reservation'
            ? reservationId
            : undefined,
        customerName:
          customerName.trim() ||
          (incomeSource === 'reservation' ? selectedReservation?.fullName : ''),
        description,
        category,
        occurredAt: riyadhDateTimeToIso(occurredAt),
        grossAmount: Number(grossAmount),
        discountAmount: direction === 'expense' ? 0 : Number(discountAmount),
        paymentMethod,
        status: paymentStatus,
        receiptPath: uploadedPath ?? (clearReceipt ? undefined : editing?.receiptPath ?? undefined),
        notes,
      };

      try {
        if (editing) {
          await updateAccountingTransaction(editing.id, input);
        } else {
          await createAccountingTransaction(input);
        }
      } catch (error) {
        if (uploadedPath) {
          try {
            await deleteAccountingReceipt(uploadedPath);
          } catch (cleanupError) {
            console.error('Could not clean up unattached receipt:', cleanupError);
          }
        }
        throw error;
      }

      let saveNotice = editing
        ? 'تم تحديث العملية وحفظ سجل التغيير.'
        : 'تم تسجيل العملية المالية.';
      const oldReceiptPath = editing?.receiptPath;
      if (oldReceiptPath && input.receiptPath !== oldReceiptPath) {
        try {
          await deleteAccountingReceipt(oldReceiptPath);
        } catch (cleanupError) {
          console.error('Could not remove replaced accounting receipt:', cleanupError);
          saveNotice += ' تعذّر حذف ملف الفاتورة القديم.';
        }
      }
      setIsFormOpen(false);
      setFeedback(saveNotice);
      await refresh();
    } catch (error) {
      setFormError(
        error instanceof Error ? error.message : 'تعذّر حفظ العملية المالية.'
      );
    } finally {
      setFormBusy(false);
    }
  };

  const handleMarkPaid = async (transaction: AccountingTransaction) => {
    try {
      await setAccountingTransactionStatus(transaction.id, 'paid');
      setFeedback(`تم تأكيد تحصيل ${transaction.transactionNumber}.`);
      await refresh();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'تعذّر تحديث حالة السداد.');
    }
  };

  const handleVoidExpense = async (transaction: AccountingTransaction) => {
    if (!window.confirm(`هل تريد إلغاء المصروف ${transaction.transactionNumber}؟ سيبقى محفوظاً في سجل التدقيق.`)) {
      return;
    }
    try {
      await voidAccountingExpense(transaction.id);
      setFeedback('تم إلغاء المصروف وحفظه في سجل التدقيق.');
      await refresh();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'تعذّر إلغاء المصروف.');
    }
  };

  const handleAudit = async (transaction: AccountingTransaction) => {
    if (auditTransactionId === transaction.id) {
      setAuditTransactionId(null);
      return;
    }
    setAuditTransactionId(transaction.id);
    setAuditError('');
    try {
      setAuditEntries(await getAccountingAudit(transaction.id));
    } catch (error) {
      setAuditError(
        error instanceof Error ? error.message : 'تعذّر تحميل سجل التدقيق.'
      );
    }
  };

  const handleOpenReceipt = async (path: string) => {
    const popup = window.open('about:blank', '_blank');
    if (!popup) {
      setFeedback('اسمح بفتح النوافذ المنبثقة لعرض الفاتورة.');
      return;
    }
    popup.opener = null;
    try {
      popup.location.href = await getAccountingReceiptUrl(path);
    } catch (error) {
      popup.close();
      setFeedback(error instanceof Error ? error.message : 'تعذّر فتح الفاتورة.');
    }
  };

  return (
    <section className="space-y-5 accounting-report">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between accounting-print-hide">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-[#2E1B12]">
            النظام المحاسبي
          </h2>
          <p className="mt-1 text-sm text-[#7D5838]">
            دفتر مركزي للإيرادات والمصروفات، مع سجل تدقيق للعمليات.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => downloadCsv(visibleTransactions)}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#3B2318]/15 bg-[#FAF6F0] px-3 text-sm font-bold text-[#3B2318] hover:bg-[#E9DFCE]"
          >
            <Download className="h-4 w-4" />
            Excel (CSV)
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-[#3B2318]/15 bg-[#FAF6F0] px-3 text-sm font-bold text-[#3B2318] hover:bg-[#E9DFCE]"
          >
            <Printer className="h-4 w-4" />
            طباعة / PDF
          </button>
          <button
            type="button"
            onClick={openNewForm}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#2E1B12] px-4 text-sm font-bold text-[#F5EFE6] hover:bg-[#3B2318]"
          >
            <Plus className="h-4 w-4 text-[#C69763]" />
            إضافة عملية
          </button>
        </div>
      </header>

      <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-[#3B2318]/10 bg-[#FAF6F0] p-4 accounting-print-hide">
        <label className="space-y-1 text-xs font-bold text-[#7D5838]">
          <span>من تاريخ</span>
          <input
            type="date"
            value={startDate}
            max={endDate}
            onChange={(event) => setStartDate(event.target.value)}
            className="block min-h-10 rounded-lg border border-[#3B2318]/15 bg-white px-3 text-sm text-[#2E1B12]"
          />
        </label>
        <label className="space-y-1 text-xs font-bold text-[#7D5838]">
          <span>إلى تاريخ</span>
          <input
            type="date"
            value={endDate}
            min={startDate}
            max={riyadhDate()}
            onChange={(event) => setEndDate(event.target.value)}
            className="block min-h-10 rounded-lg border border-[#3B2318]/15 bg-white px-3 text-sm text-[#2E1B12]"
          />
        </label>
        <p className="text-xs text-[#7D5838]">
          جميع الفترات والتقارير تعتمد توقيت الرياض.
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-[#C69763]/40 bg-[#E9DFCE]/60 px-4 py-3 text-sm font-bold text-[#3B2318] accounting-print-hide"
        >
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback('')} aria-label="إخفاء">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {loadError && (
        <div role="alert" className="rounded-xl bg-[#8A3B3B]/10 p-4 text-sm font-bold text-[#8A3B3B]">
          {loadError}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl bg-[#FAF6F0] py-16 text-center text-sm text-[#7D5838]">
          جاري تحميل السجل المحاسبي...
        </div>
      ) : summary ? (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            <SummaryCard title="الإيرادات اليومية المحصلة" value={formatMoney(summary.daily_income)} icon={TrendingUp} tone="text-[#52682B]" />
            <SummaryCard title="الإيرادات الأسبوعية المحصلة" value={formatMoney(summary.weekly_income)} icon={TrendingUp} tone="text-[#52682B]" />
            <SummaryCard title="الإيرادات الشهرية المحصلة" value={formatMoney(summary.monthly_income)} icon={TrendingUp} tone="text-[#52682B]" />
            <SummaryCard title="الإيرادات المحصلة للفترة" value={formatMoney(summary.range_income)} icon={TrendingUp} tone="text-[#52682B]" />
            <SummaryCard title="صافي الربح النقدي للفترة" value={formatMoney(summary.net_profit)} icon={Wallet} tone={summary.net_profit >= 0 ? 'text-[#52682B]' : 'text-[#8A3B3B]'} />
            <SummaryCard title="المصروفات للفترة" value={formatMoney(summary.expense_total)} icon={TrendingDown} tone="text-[#8A3B3B]" />
            <SummaryCard title="مستحقات التحصيل" value={formatMoney(summary.receivables)} icon={Clock3} tone="text-[#9C6F3E]" />
            <SummaryCard title="مستحقات الدفع" value={formatMoney(summary.payables)} icon={Clock3} tone="text-[#9C6F3E]" />
            <SummaryCard title="عدد العمليات المالية" value={new Intl.NumberFormat('ar-SA').format(summary.transaction_count)} icon={FileText} />
            <SummaryCard title="الخصومات المسجلة" value={formatMoney(summary.discount_total)} icon={TrendingDown} tone="text-[#9C6F3E]" />
            <SummaryCard title="تكلفة مكافآت الولاء المسجلة" value={formatMoney(summary.loyalty_reward_cost)} icon={Wallet} tone="text-[#9C6F3E]" />
            <SummaryCard title="نقاط ولاء مكتسبة" value={new Intl.NumberFormat('ar-SA').format(summary.loyalty_points_earned)} icon={TrendingUp} />
            <SummaryCard title="نقاط ولاء مستبدلة" value={new Intl.NumberFormat('ar-SA').format(summary.loyalty_points_redeemed)} icon={TrendingDown} />
          </div>

          <div className="rounded-2xl border border-[#3B2318]/10 bg-[#FAF6F0] p-5">
            <div className="mb-4">
              <h3 className="font-display font-bold text-[#2E1B12]">الإيرادات والمصروفات المحصلة</h3>
              <p className="text-xs text-[#7D5838]">مقارنة يومية وأسبوعية وشهرية — صافي نقدي.</p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              {chartValues.map((period) => (
                <div key={period.label} className="space-y-3 text-center">
                  <div className="flex h-32 items-end justify-center gap-2 border-b border-[#3B2318]/10 pb-2">
                    <div
                      className="w-8 rounded-t-md bg-[#657D39]"
                      style={{ height: `${Math.max(3, (period.income / chartMaximum) * 100)}%` }}
                      title={`إيراد ${formatMoney(period.income)}`}
                    />
                    <div
                      className="w-8 rounded-t-md bg-[#C69763]"
                      style={{ height: `${Math.max(3, (period.expenses / chartMaximum) * 100)}%` }}
                      title={`مصروف ${formatMoney(period.expenses)}`}
                    />
                  </div>
                  <p className="text-xs font-bold text-[#3B2318]">{period.label}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-4 text-xs text-[#7D5838]">
              <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-[#657D39]" />إيرادات</span>
              <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-[#C69763]" />مصروفات</span>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <section className="rounded-2xl border border-[#3B2318]/10 bg-[#FAF6F0] p-5">
              <h3 className="font-display font-bold text-[#2E1B12]">الإيرادات حسب طريقة الدفع</h3>
              {paymentBreakdown.length === 0 ? (
                <p className="mt-3 text-sm text-[#7D5838]">لا توجد إيرادات محصلة في الفترة.</p>
              ) : (
                <ul className="mt-3 divide-y divide-[#3B2318]/10">
                  {paymentBreakdown.map(([method, amount]) => (
                    <li key={method} className="flex justify-between gap-3 py-2 text-sm">
                      <span>{PAYMENT_LABELS[method] ?? method}</span>
                      <strong className="tabular-nums">{formatMoney(amount)}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="rounded-2xl border border-[#3B2318]/10 bg-[#FAF6F0] p-5">
              <h3 className="font-display font-bold text-[#2E1B12]">المبيعات حسب قناة الطلب</h3>
              {orderChannelBreakdown.length === 0 ? (
                <p className="mt-3 text-sm text-[#7D5838]">لا توجد طلبات محصلة في الفترة.</p>
              ) : (
                <ul className="mt-3 divide-y divide-[#3B2318]/10">
                  {orderChannelBreakdown.map(([channel, amount]) => (
                    <li key={channel} className="flex justify-between gap-3 py-2 text-sm">
                      <span>{orderTypeLabel(channel)}</span>
                      <strong className="tabular-nums">{formatMoney(amount)}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <div className="rounded-xl border border-[#C69763]/35 bg-[#E9DFCE]/45 px-4 py-3 text-xs leading-6 text-[#6D4B2F]">
            <strong>أساس التسجيل:</strong> الطلبات الجديدة تظهر كمبالغ مستحقة؛ لا تدخل ضمن الإيرادات أو الربح النقدي حتى يؤكد المدير التحصيل. الطلبات القديمة تُرحّل كمستحقة لعدم وجود حالة دفع سابقة. الحجوزات تُسجل يدوياً بالمبلغ المقبوض. لم يظهر نظام ولاء في ملفات المشروع، لذلك لا تُحتسب نقاط أو خصومات ولاء تلقائياً، وتبقى مؤشرات الولاء صفراً حتى إضافة قواعد ونظام فعلي.
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#3B2318]/10 bg-[#FAF6F0]">
            <div className="flex flex-col gap-3 border-b border-[#3B2318]/10 p-4 sm:flex-row sm:items-center sm:justify-between accounting-print-hide">
              <h3 className="font-display font-bold text-[#2E1B12]">سجل العمليات المالية</h3>
              <div className="flex flex-wrap gap-2">
                <label className="relative">
                  <Search className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D5838]" />
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="بحث بالرقم أو الوصف"
                    className="min-h-10 w-full rounded-lg border border-[#3B2318]/15 bg-white py-2 pr-9 pl-3 text-sm sm:w-52"
                  />
                </label>
                <select
                  value={directionFilter}
                  onChange={(event) => setDirectionFilter(event.target.value)}
                  className="min-h-10 rounded-lg border border-[#3B2318]/15 bg-white px-2 text-sm"
                >
                  <option value="all">كل الأنواع</option>
                  <option value="income">الإيرادات</option>
                  <option value="expense">المصروفات</option>
                </select>
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  className="min-h-10 rounded-lg border border-[#3B2318]/15 bg-white px-2 text-sm"
                >
                  <option value="all">كل الحالات</option>
                  <option value="paid">مدفوع</option>
                  <option value="due">مستحق</option>
                  <option value="void">ملغي</option>
                </select>
              </div>
            </div>

            {visibleTransactions.length === 0 ? (
              <div className="px-4 py-14 text-center text-sm text-[#7D5838]">
                لا توجد عمليات ضمن الفترة والفلاتر المحددة.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1050px] text-right text-sm">
                  <thead className="bg-[#E9DFCE]/70 text-xs text-[#3B2318]">
                    <tr>
                      <th className="px-3 py-3">رقم العملية / التاريخ</th>
                      <th className="px-3 py-3">المصدر والوصف</th>
                      <th className="px-3 py-3">الإجمالي / الخصم / الصافي</th>
                      <th className="px-3 py-3">الدفع والحالة</th>
                      <th className="px-3 py-3 accounting-print-hide">إجراءات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#3B2318]/[0.08]">
                    {visibleTransactions.map((transaction) => (
                      <tr key={transaction.id} className="align-top">
                        <td className="whitespace-nowrap px-3 py-3">
                          <p className="font-bold tabular-nums">{transaction.transactionNumber}</p>
                          <p className="mt-1 text-xs text-[#7D5838]">
                            {formatRiyadhDateTime(transaction.occurredAt)}
                          </p>
                        </td>
                        <td className="px-3 py-3">
                          <span className={`mb-1 inline-flex rounded-md px-2 py-0.5 text-[11px] font-bold ${
                            transaction.direction === 'income'
                              ? 'bg-[#657D39]/15 text-[#495F26]'
                              : 'bg-[#C69763]/20 text-[#7D5838]'
                          }`}>
                            {sourceLabel(transaction.source)}
                          </span>
                          <p className="font-semibold">{transaction.description}</p>
                          <p className="mt-1 text-xs text-[#7D5838]">
                            {CATEGORY_LABELS[transaction.category] ?? transaction.category}
                            {transaction.customerName ? ` · ${transaction.customerName}` : ''}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 tabular-nums">
                          <p>الإجمالي: {formatMoney(transaction.grossAmount)}</p>
                          {transaction.discountAmount > 0 && (
                            <p className="text-xs text-[#9C6F3E]">الخصم: {formatMoney(transaction.discountAmount)}</p>
                          )}
                          <p className="font-bold">الصافي: {formatMoney(transaction.netAmount)}</p>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3">
                          <p>{PAYMENT_LABELS[transaction.paymentMethod] ?? transaction.paymentMethod}</p>
                          <span className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-xs font-bold ${
                            transaction.status === 'paid'
                              ? 'bg-[#657D39]/15 text-[#495F26]'
                              : transaction.status === 'due'
                              ? 'bg-[#C69763]/20 text-[#7D5838]'
                              : 'bg-[#8A3B3B]/10 text-[#8A3B3B]'
                          }`}>
                            {STATUS_LABELS[transaction.status]}
                          </span>
                        </td>
                        <td className="px-3 py-3 accounting-print-hide">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {transaction.status === 'due' && (
                              <button
                                type="button"
                                onClick={() => void handleMarkPaid(transaction)}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#657D39]/15 px-2 py-1.5 text-xs font-bold text-[#495F26]"
                              >
                                <Check className="h-3.5 w-3.5" /> تأكيد السداد
                              </button>
                            )}
                            {transaction.source !== 'order' && transaction.status !== 'void' && (
                              <button
                                type="button"
                                onClick={() => openEditForm(transaction)}
                                className="rounded-lg p-1.5 text-[#7D5838] hover:bg-[#E9DFCE]"
                                aria-label="تعديل العملية"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                            )}
                            {transaction.direction === 'expense' && transaction.source === 'expense' && transaction.status !== 'void' && (
                              <button
                                type="button"
                                onClick={() => void handleVoidExpense(transaction)}
                                className="rounded-lg p-1.5 text-[#8A3B3B] hover:bg-[#8A3B3B]/10"
                                aria-label="إلغاء المصروف"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                            {transaction.receiptPath && (
                              <button
                                type="button"
                                onClick={() => void handleOpenReceipt(transaction.receiptPath!)}
                                className="rounded-lg p-1.5 text-[#7D5838] hover:bg-[#E9DFCE]"
                                aria-label="فتح الفاتورة"
                              >
                                <FileText className="h-4 w-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void handleAudit(transaction)}
                              className="rounded-lg p-1.5 text-[#7D5838] hover:bg-[#E9DFCE]"
                              aria-label="سجل التغييرات"
                            >
                              <FileClock className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {auditTransactionId && (
            <div className="rounded-2xl border border-[#3B2318]/10 bg-[#FAF6F0] p-4 accounting-print-hide">
              <h3 className="mb-3 font-bold text-[#2E1B12]">سجل تدقيق العملية</h3>
              {auditError ? (
                <p role="alert" className="text-sm text-[#8A3B3B]">{auditError}</p>
              ) : auditEntries.length === 0 ? (
                <p className="text-sm text-[#7D5838]">لا توجد تغييرات مسجلة.</p>
              ) : (
                <div className="space-y-3">
                  {auditEntries.map((entry) => (
                    <details key={entry.id} className="rounded-xl bg-[#E9DFCE]/50 p-3">
                      <summary className="cursor-pointer text-sm font-bold">
                        {entry.operation === 'INSERT' ? 'إنشاء' : entry.operation === 'UPDATE' ? 'تعديل' : 'حذف'}
                        {' · '}
                        {formatRiyadhDateTime(entry.occurredAt)}
                      </summary>
                      <pre className="mt-3 overflow-x-auto whitespace-pre-wrap break-all text-xs text-[#3B2318]">
                        {JSON.stringify({ before: entry.oldData, after: entry.newData }, null, 2)}
                      </pre>
                    </details>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      ) : null}

      {isFormOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#1B0F0A]/65 p-3 sm:p-6 accounting-print-hide">
          <form
            onSubmit={handleSave}
            className="my-auto w-full max-w-2xl space-y-4 rounded-3xl border border-[#C69763]/35 bg-[#FAF6F0] p-5 shadow-2xl sm:p-7"
            dir="rtl"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-xl font-extrabold">
                  {editing ? 'تعديل عملية مالية' : 'إضافة عملية مالية'}
                </h3>
                <p className="mt-1 text-xs text-[#7D5838]">
                  التغييرات تسجل تلقائياً في سجل التدقيق.
                </p>
              </div>
              <button type="button" onClick={() => setIsFormOpen(false)} aria-label="إغلاق">
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <p
                role="alert"
                className="rounded-xl bg-[#8A3B3B]/10 px-3 py-2 text-sm font-bold text-[#8A3B3B]"
              >
                {formError}
              </p>
            )}

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-xs font-bold">
                <span>نوع العملية</span>
                <select
                  value={direction}
                  onChange={(event) => {
                    const value = event.target.value as AccountingDirection;
                    setDirection(value);
                    setCategory('other');
                    if (value === 'expense') setIncomeSource('manual');
                  }}
                  disabled={Boolean(editing)}
                  className="min-h-11 w-full rounded-lg border border-[#3B2318]/15 bg-white px-3 text-sm"
                >
                  <option value="expense">مصروف</option>
                  <option value="income">إيراد</option>
                </select>
              </label>
              {direction === 'income' ? (
                <label className="space-y-1 text-xs font-bold">
                  <span>مصدر الإيراد</span>
                  <select
                    value={incomeSource}
                    onChange={(event) => setIncomeSource(event.target.value as IncomeSource)}
                    disabled={Boolean(editing)}
                    className="min-h-11 w-full rounded-lg border border-[#3B2318]/15 bg-white px-3 text-sm"
                  >
                    <option value="manual">مصدر آخر</option>
                    <option value="reservation">حجز مدفوع</option>
                  </select>
                </label>
              ) : (
                <label className="space-y-1 text-xs font-bold">
                  <span>تصنيف المصروف</span>
                  <select
                    value={category}
                    onChange={(event) => setCategory(event.target.value)}
                    className="min-h-11 w-full rounded-lg border border-[#3B2318]/15 bg-white px-3 text-sm"
                  >
                    {EXPENSE_CATEGORIES.map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </label>
              )}
            </div>

            {direction === 'income' && (
              <div className="grid grid-cols-2 gap-3">
                {incomeSource === 'reservation' ? (
                  <label className="space-y-1 text-xs font-bold">
                    <span>الحجز المرتبط</span>
                    <select
                      value={reservationId}
                      onChange={(event) => {
                        const value = event.target.value;
                        setReservationId(value);
                        const reservation = reservations.find((item) => item.id === value);
                        if (reservation) setCustomerName(reservation.fullName);
                      }}
                      disabled={Boolean(editing)}
                      required
                      className="min-h-11 w-full rounded-lg border border-[#3B2318]/15 bg-white px-3 text-sm"
                    >
                      <option value="">اختر حجزاً</option>
                      {reservations.map((reservation) => (
                        <option key={reservation.id} value={reservation.id}>
                          {reservation.code} · {reservation.fullName} · {reservation.date}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <label className="space-y-1 text-xs font-bold">
                    <span>تصنيف الإيراد</span>
                    <input
                      value={category}
                      onChange={(event) => setCategory(event.target.value)}
                      placeholder="مثال: catering"
                      className="min-h-11 w-full rounded-lg border border-[#3B2318]/15 bg-white px-3 text-sm"
                    />
                  </label>
                )}
                <label className="space-y-1 text-xs font-bold">
                  <span>اسم العميل (اختياري)</span>
                  <input
                    value={customerName}
                    onChange={(event) => setCustomerName(event.target.value)}
                    className="min-h-11 w-full rounded-lg border border-[#3B2318]/15 bg-white px-3 text-sm"
                  />
                </label>
              </div>
            )}

            <label className="block space-y-1 text-xs font-bold">
              <span>اسم المصروف / وصف الإيراد</span>
              <input
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                required
                maxLength={180}
                className="min-h-11 w-full rounded-lg border border-[#3B2318]/15 bg-white px-3 text-sm"
              />
            </label>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <label className="space-y-1 text-xs font-bold">
                <span>المبلغ ({CURRENCY_LABEL})</span>
                <input
                  type="number"
                  value={grossAmount}
                  onChange={(event) => setGrossAmount(event.target.value)}
                  min="0"
                  step="0.01"
                  required
                  className="min-h-11 w-full rounded-lg border border-[#3B2318]/15 bg-white px-3 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-bold">
                <span>الخصم ({CURRENCY_LABEL})</span>
                <input
                  type="number"
                  value={direction === 'expense' ? '0' : discountAmount}
                  onChange={(event) => setDiscountAmount(event.target.value)}
                  min="0"
                  step="0.01"
                  disabled={direction === 'expense'}
                  className="min-h-11 w-full rounded-lg border border-[#3B2318]/15 bg-white px-3 text-sm"
                />
              </label>
              <label className="space-y-1 text-xs font-bold">
                <span>تاريخ العملية</span>
                <input
                  type="datetime-local"
                  value={occurredAt}
                  onChange={(event) => setOccurredAt(event.target.value)}
                  required
                  className="min-h-11 w-full rounded-lg border border-[#3B2318]/15 bg-white px-2 text-xs"
                />
              </label>
              <label className="space-y-1 text-xs font-bold">
                <span>طريقة الدفع</span>
                <select
                  value={paymentMethod}
                  onChange={(event) => setPaymentMethod(event.target.value)}
                  className="min-h-11 w-full rounded-lg border border-[#3B2318]/15 bg-white px-2 text-sm"
                >
                  {Object.entries(PAYMENT_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1 text-xs font-bold">
                <span>حالة الدفع</span>
                <select
                  value={paymentStatus}
                  onChange={(event) => setPaymentStatus(event.target.value as 'paid' | 'due')}
                  className="min-h-11 w-full rounded-lg border border-[#3B2318]/15 bg-white px-3 text-sm"
                >
                  <option value="paid">مدفوع / تم التحصيل</option>
                  <option value="due">مستحق</option>
                </select>
              </label>
              <label className="space-y-1 text-xs font-bold">
                <span>فاتورة مرفقة (اختياري)</span>
                <input
                  type="file"
                  accept="application/pdf,image/jpeg,image/png,image/webp"
                  onChange={(event) => setReceiptFile(event.target.files?.[0] ?? null)}
                  className="block min-h-11 w-full rounded-lg border border-[#3B2318]/15 bg-white px-2 py-2 text-xs"
                />
              </label>
            </div>

            {editing?.receiptPath && !receiptFile && (
              <label className="flex items-center gap-2 text-xs text-[#7D5838]">
                <input
                  type="checkbox"
                  checked={clearReceipt}
                  onChange={(event) => setClearReceipt(event.target.checked)}
                />
                إزالة رابط الفاتورة من العملية
              </label>
            )}

            <label className="block space-y-1 text-xs font-bold">
              <span>ملاحظات</span>
              <textarea
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                rows={2}
                maxLength={1000}
                className="w-full rounded-lg border border-[#3B2318]/15 bg-white px-3 py-2 text-sm"
              />
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsFormOpen(false)}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#3B2318]/15 px-4 text-sm font-bold text-[#3B2318]"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={formBusy}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#2E1B12] px-5 text-sm font-bold text-[#F5EFE6] disabled:opacity-60"
              >
                <Check className="h-4 w-4 text-[#C69763]" />
                {formBusy ? 'جاري الحفظ...' : 'حفظ العملية'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
