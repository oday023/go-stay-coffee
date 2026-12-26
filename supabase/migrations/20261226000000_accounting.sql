-- Additive accounting migration for Go Stay Coffee.
-- Run after supabase/schema.sql. Existing orders are imported as receivables
-- because the current order schema does not contain verified payment status.

create sequence if not exists public.accounting_transaction_number_seq;

create table if not exists public.accounting_transactions (
  id uuid primary key default gen_random_uuid(),
  transaction_number text not null unique default (
    'FIN-' || to_char(now(), 'YYYYMMDD') || '-' ||
    lpad(nextval('public.accounting_transaction_number_seq')::text, 8, '0')
  ),
  direction text not null check (direction in ('income', 'expense')),
  source text not null check (source in ('order', 'reservation', 'manual', 'expense')),
  reference_id uuid,
  order_id uuid references public.orders(id) on delete set null,
  order_type text check (order_type is null or order_type in ('dine-in', 'pickup', 'delivery')),
  reservation_id uuid references public.reservations(id) on delete set null,
  customer_name text,
  description text not null,
  category text not null default 'other',
  occurred_at timestamptz not null default now(),
  gross_amount numeric(12, 2) not null check (gross_amount >= 0),
  discount_amount numeric(12, 2) not null default 0 check (discount_amount >= 0),
  net_amount numeric(12, 2) generated always as (gross_amount - discount_amount) stored,
  payment_method text not null default 'cash'
    check (payment_method in ('cash', 'card', 'bank_transfer', 'other')),
  status text not null default 'paid' check (status in ('due', 'paid', 'void')),
  loyalty_points_earned integer not null default 0 check (loyalty_points_earned >= 0),
  loyalty_points_redeemed integer not null default 0 check (loyalty_points_redeemed >= 0),
  loyalty_reward_cost numeric(12, 2) not null default 0 check (loyalty_reward_cost >= 0),
  loyalty_customer_key text,
  receipt_path text,
  notes text not null default '',
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint accounting_discount_within_gross check (discount_amount <= gross_amount),
  constraint accounting_expense_has_no_discount
    check (direction <> 'expense' or discount_amount = 0),
  constraint accounting_order_source_has_order
    check (source <> 'order' or (direction = 'income' and reference_id is not null)),
  constraint accounting_reservation_source_has_reservation
    check (source <> 'reservation' or direction = 'income'),
  constraint accounting_expense_source_has_expense
    check ((source = 'expense') = (direction = 'expense'))
);

create unique index if not exists accounting_order_reference_unique
  on public.accounting_transactions(reference_id)
  where source = 'order';

create index if not exists accounting_transactions_occurred_at
  on public.accounting_transactions(occurred_at desc);
create index if not exists accounting_transactions_direction_status_date
  on public.accounting_transactions(direction, status, occurred_at desc);
create index if not exists accounting_transactions_reservation
  on public.accounting_transactions(reservation_id)
  where reservation_id is not null;

create table if not exists public.accounting_audit_log (
  id bigint generated always as identity primary key,
  transaction_id uuid,
  transaction_number text,
  operation text not null check (operation in ('INSERT', 'UPDATE', 'DELETE')),
  actor_id uuid references auth.users(id) on delete set null,
  occurred_at timestamptz not null default now(),
  old_data jsonb,
  new_data jsonb
);

create index if not exists accounting_audit_transaction_date
  on public.accounting_audit_log(transaction_id, occurred_at desc);

alter table public.accounting_transactions enable row level security;
alter table public.accounting_audit_log enable row level security;

drop policy if exists "Super admin manage accounting transactions"
  on public.accounting_transactions;
create policy "Super admin manage accounting transactions"
  on public.accounting_transactions for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists "Super admin read accounting audit"
  on public.accounting_audit_log;
create policy "Super admin read accounting audit"
  on public.accounting_audit_log for select
  using (public.is_super_admin());

revoke all on table public.accounting_transactions from public, anon, authenticated;
grant select, insert, update, delete on table public.accounting_transactions to authenticated;
revoke all on table public.accounting_audit_log from public, anon, authenticated;
grant select on table public.accounting_audit_log to authenticated;
revoke all on sequence public.accounting_transaction_number_seq from public, anon, authenticated;
grant usage, select on sequence public.accounting_transaction_number_seq to authenticated;

drop trigger if exists set_updated_at_accounting_transactions
  on public.accounting_transactions;
create trigger set_updated_at_accounting_transactions
  before update on public.accounting_transactions
  for each row execute function public.handle_updated_at();

create or replace function public.audit_accounting_transaction()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.accounting_audit_log (
    transaction_id,
    transaction_number,
    operation,
    actor_id,
    old_data,
    new_data
  )
  values (
    coalesce(new.id, old.id),
    coalesce(new.transaction_number, old.transaction_number),
    tg_op,
    (select auth.uid()),
    case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) else null end,
    case when tg_op in ('INSERT', 'UPDATE') then to_jsonb(new) else null end
  );

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

revoke all on function public.audit_accounting_transaction() from public, anon, authenticated;

create or replace function public.record_order_accounting_transaction()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.accounting_transactions (
    direction,
    source,
    reference_id,
    order_id,
    order_type,
    customer_name,
    description,
    category,
    occurred_at,
    gross_amount,
    payment_method,
    status
  )
  values (
    'income',
    'order',
    new.id,
    new.id,
    new.order_type,
    new.customer_name,
    'طلب رقم ' || new.order_number,
    'food_order',
    new.created_at,
    new.total,
    new.payment_method,
    'due'
  )
  on conflict (reference_id) where source = 'order' do nothing;

  return new;
end;
$$;

revoke all on function public.record_order_accounting_transaction()
  from public, anon, authenticated;

drop trigger if exists record_order_accounting_transaction
  on public.orders;
create trigger record_order_accounting_transaction
  after insert on public.orders
  for each row execute function public.record_order_accounting_transaction();

create or replace function public.void_deleted_order_accounting_transaction()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.accounting_transactions
  set status = 'void',
      updated_at = now(),
      notes = case
        when notes = '' then 'تم حذف الطلب الأصلي.'
        else notes || E'\nتم حذف الطلب الأصلي.'
      end
  where source = 'order'
    and reference_id = old.id
    and status <> 'void';

  return old;
end;
$$;

revoke all on function public.void_deleted_order_accounting_transaction()
  from public, anon, authenticated;

drop trigger if exists void_deleted_order_accounting_transaction
  on public.orders;
create trigger void_deleted_order_accounting_transaction
  after delete on public.orders
  for each row execute function public.void_deleted_order_accounting_transaction();

-- Backfill existing orders once; unknown historical payments are not assumed paid.
insert into public.accounting_transactions (
  direction,
  source,
  reference_id,
  order_id,
  order_type,
  customer_name,
  description,
  category,
  occurred_at,
  gross_amount,
  payment_method,
  status
)
select
  'income',
  'order',
  orders.id,
  orders.id,
  orders.order_type,
  orders.customer_name,
  'طلب رقم ' || orders.order_number,
  'food_order',
  orders.created_at,
  orders.total,
  orders.payment_method,
  'due'
from public.orders as orders
on conflict (reference_id) where source = 'order' do nothing;

drop trigger if exists audit_accounting_transaction
  on public.accounting_transactions;
create trigger audit_accounting_transaction
  after insert or update or delete on public.accounting_transactions
  for each row execute function public.audit_accounting_transaction();

create or replace function public.get_accounting_summary(
  p_start_date date,
  p_end_date date
)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result jsonb;
  riyadh_today date := timezone('Asia/Riyadh', now())::date;
begin
  if not public.is_super_admin() then
    raise exception 'Not authorized to read accounting data.'
      using errcode = '42501';
  end if;
  if p_start_date is null or p_end_date is null or p_start_date > p_end_date then
    raise exception 'Invalid accounting date range.'
      using errcode = '22023';
  end if;

  select jsonb_build_object(
    'income_total', coalesce(sum(net_amount) filter (
      where direction = 'income' and status = 'paid'
        and occurred_at >= p_start_date::timestamp at time zone 'Asia/Riyadh'
        and occurred_at < (p_end_date + 1)::timestamp at time zone 'Asia/Riyadh'
    ), 0),
    'expense_total', coalesce(sum(net_amount) filter (
      where direction = 'expense'
        and occurred_at >= p_start_date::timestamp at time zone 'Asia/Riyadh'
        and occurred_at < (p_end_date + 1)::timestamp at time zone 'Asia/Riyadh'
    ), 0),
    'expense_paid', coalesce(sum(net_amount) filter (
      where direction = 'expense' and status = 'paid'
        and occurred_at >= p_start_date::timestamp at time zone 'Asia/Riyadh'
        and occurred_at < (p_end_date + 1)::timestamp at time zone 'Asia/Riyadh'
    ), 0),
    'net_profit', coalesce(sum(net_amount) filter (
      where direction = 'income' and status = 'paid'
        and occurred_at >= p_start_date::timestamp at time zone 'Asia/Riyadh'
        and occurred_at < (p_end_date + 1)::timestamp at time zone 'Asia/Riyadh'
    ), 0) - coalesce(sum(net_amount) filter (
      where direction = 'expense' and status = 'paid'
        and occurred_at >= p_start_date::timestamp at time zone 'Asia/Riyadh'
        and occurred_at < (p_end_date + 1)::timestamp at time zone 'Asia/Riyadh'
    ), 0) - coalesce(sum(loyalty_reward_cost) filter (
      where direction = 'income' and status = 'paid'
        and occurred_at >= p_start_date::timestamp at time zone 'Asia/Riyadh'
        and occurred_at < (p_end_date + 1)::timestamp at time zone 'Asia/Riyadh'
    ), 0),
    'receivables', coalesce(sum(net_amount) filter (
      where direction = 'income' and status = 'due'
        and occurred_at >= p_start_date::timestamp at time zone 'Asia/Riyadh'
        and occurred_at < (p_end_date + 1)::timestamp at time zone 'Asia/Riyadh'
    ), 0),
    'payables', coalesce(sum(net_amount) filter (
      where direction = 'expense' and status = 'due'
        and occurred_at >= p_start_date::timestamp at time zone 'Asia/Riyadh'
        and occurred_at < (p_end_date + 1)::timestamp at time zone 'Asia/Riyadh'
    ), 0),
    'transaction_count', count(*) filter (
      where status <> 'void'
        and occurred_at >= p_start_date::timestamp at time zone 'Asia/Riyadh'
        and occurred_at < (p_end_date + 1)::timestamp at time zone 'Asia/Riyadh'
    ),
    'discount_total', coalesce(sum(discount_amount) filter (
      where direction = 'income' and status <> 'void'
        and occurred_at >= p_start_date::timestamp at time zone 'Asia/Riyadh'
        and occurred_at < (p_end_date + 1)::timestamp at time zone 'Asia/Riyadh'
    ), 0),
    'loyalty_reward_cost', coalesce(sum(loyalty_reward_cost) filter (
      where direction = 'income' and status <> 'void'
        and occurred_at >= p_start_date::timestamp at time zone 'Asia/Riyadh'
        and occurred_at < (p_end_date + 1)::timestamp at time zone 'Asia/Riyadh'
    ), 0),
    'loyalty_points_earned', coalesce(sum(loyalty_points_earned) filter (
      where direction = 'income' and status <> 'void'
        and occurred_at >= p_start_date::timestamp at time zone 'Asia/Riyadh'
        and occurred_at < (p_end_date + 1)::timestamp at time zone 'Asia/Riyadh'
    ), 0),
    'loyalty_points_redeemed', coalesce(sum(loyalty_points_redeemed) filter (
      where direction = 'income' and status <> 'void'
        and occurred_at >= p_start_date::timestamp at time zone 'Asia/Riyadh'
        and occurred_at < (p_end_date + 1)::timestamp at time zone 'Asia/Riyadh'
    ), 0),
    'daily_income', coalesce(sum(net_amount) filter (
      where direction = 'income' and status = 'paid'
        and occurred_at >= riyadh_today::timestamp at time zone 'Asia/Riyadh'
        and occurred_at < (riyadh_today + 1)::timestamp at time zone 'Asia/Riyadh'
    ), 0),
    'weekly_income', coalesce(sum(net_amount) filter (
      where direction = 'income' and status = 'paid'
        and occurred_at >= (riyadh_today - 6)::timestamp at time zone 'Asia/Riyadh'
        and occurred_at < (riyadh_today + 1)::timestamp at time zone 'Asia/Riyadh'
    ), 0),
    'monthly_income', coalesce(sum(net_amount) filter (
      where direction = 'income' and status = 'paid'
        and occurred_at >= date_trunc('month', riyadh_today::timestamp) at time zone 'Asia/Riyadh'
        and occurred_at < (riyadh_today + 1)::timestamp at time zone 'Asia/Riyadh'
    ), 0),
    'daily_expenses', coalesce(sum(net_amount) filter (
      where direction = 'expense' and status = 'paid'
        and occurred_at >= riyadh_today::timestamp at time zone 'Asia/Riyadh'
        and occurred_at < (riyadh_today + 1)::timestamp at time zone 'Asia/Riyadh'
    ), 0),
    'weekly_expenses', coalesce(sum(net_amount) filter (
      where direction = 'expense' and status = 'paid'
        and occurred_at >= (riyadh_today - 6)::timestamp at time zone 'Asia/Riyadh'
        and occurred_at < (riyadh_today + 1)::timestamp at time zone 'Asia/Riyadh'
    ), 0),
    'monthly_expenses', coalesce(sum(net_amount) filter (
      where direction = 'expense' and status = 'paid'
        and occurred_at >= date_trunc('month', riyadh_today::timestamp) at time zone 'Asia/Riyadh'
        and occurred_at < (riyadh_today + 1)::timestamp at time zone 'Asia/Riyadh'
    ), 0),
    'range_income', coalesce(sum(net_amount) filter (
      where direction = 'income' and status = 'paid'
        and occurred_at >= p_start_date::timestamp at time zone 'Asia/Riyadh'
        and occurred_at < (p_end_date + 1)::timestamp at time zone 'Asia/Riyadh'
    ), 0),
    'range_expenses', coalesce(sum(net_amount) filter (
      where direction = 'expense'
        and occurred_at >= p_start_date::timestamp at time zone 'Asia/Riyadh'
        and occurred_at < (p_end_date + 1)::timestamp at time zone 'Asia/Riyadh'
    ), 0)
  )
  into result
  from public.accounting_transactions
  where status <> 'void'
    and occurred_at >= least(
      p_start_date::timestamp at time zone 'Asia/Riyadh',
      date_trunc('month', riyadh_today::timestamp) at time zone 'Asia/Riyadh'
    )
    and occurred_at < greatest(
      (p_end_date + 1)::timestamp at time zone 'Asia/Riyadh',
      (riyadh_today + 1)::timestamp at time zone 'Asia/Riyadh'
    );

  return result;
end;
$$;

revoke all on function public.get_accounting_summary(date, date) from public, anon;
grant execute on function public.get_accounting_summary(date, date) to authenticated;

insert into storage.buckets (id, name, public)
values ('accounting-receipts', 'accounting-receipts', false)
on conflict (id) do update set public = false;

drop policy if exists "Super admin read accounting receipts" on storage.objects;
create policy "Super admin read accounting receipts"
  on storage.objects for select
  using (bucket_id = 'accounting-receipts' and public.is_super_admin());

drop policy if exists "Super admin insert accounting receipts" on storage.objects;
create policy "Super admin insert accounting receipts"
  on storage.objects for insert
  with check (bucket_id = 'accounting-receipts' and public.is_super_admin());

drop policy if exists "Super admin update accounting receipts" on storage.objects;
create policy "Super admin update accounting receipts"
  on storage.objects for update
  using (bucket_id = 'accounting-receipts' and public.is_super_admin())
  with check (bucket_id = 'accounting-receipts' and public.is_super_admin());

drop policy if exists "Super admin delete accounting receipts" on storage.objects;
create policy "Super admin delete accounting receipts"
  on storage.objects for delete
  using (bucket_id = 'accounting-receipts' and public.is_super_admin());
