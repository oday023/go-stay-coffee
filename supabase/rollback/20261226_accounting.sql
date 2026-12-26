-- Safe rollback for migrations/20261226000000_accounting.sql.
-- Removes feature access and automatic hooks but intentionally preserves all
-- accounting rows, audit history, sequence state, receipt files, and buckets.

drop trigger if exists record_order_accounting_transaction on public.orders;
drop trigger if exists void_deleted_order_accounting_transaction on public.orders;
drop trigger if exists audit_accounting_transaction on public.accounting_transactions;
drop trigger if exists set_updated_at_accounting_transactions
  on public.accounting_transactions;

drop function if exists public.record_order_accounting_transaction();
drop function if exists public.void_deleted_order_accounting_transaction();
drop function if exists public.audit_accounting_transaction();
drop function if exists public.get_accounting_summary(date, date);

drop policy if exists "Super admin manage accounting transactions"
  on public.accounting_transactions;
drop policy if exists "Super admin read accounting audit"
  on public.accounting_audit_log;
drop policy if exists "Super admin read accounting receipts" on storage.objects;
drop policy if exists "Super admin insert accounting receipts" on storage.objects;
drop policy if exists "Super admin update accounting receipts" on storage.objects;
drop policy if exists "Super admin delete accounting receipts" on storage.objects;

revoke all on table public.accounting_transactions from public, anon, authenticated;
revoke all on table public.accounting_audit_log from public, anon, authenticated;
revoke all on sequence public.accounting_transaction_number_seq from public, anon, authenticated;
