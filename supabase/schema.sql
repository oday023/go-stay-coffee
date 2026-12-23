-- =============================================================================
-- Stay Café — Supabase One-Click Database Schema & Security Policies (RLS)
-- Paste this entire script into the Supabase SQL Editor and click "Run".
-- =============================================================================

-- Enable UUID extension if not already enabled
create extension if not exists "pgcrypto";

-- Private allowlist contains the single Auth user allowed to administer the café.
create schema if not exists private;

create table if not exists private.super_admin (
  singleton boolean primary key default true check (singleton),
  user_id uuid not null unique references auth.users(id) on delete cascade
);

revoke all on schema private from public, anon, authenticated;
revoke all on table private.super_admin from public, anon, authenticated;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from private.super_admin as admin
    where admin.singleton = true
      and admin.user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_super_admin() from public, anon;
grant execute on function public.is_super_admin() to authenticated;

-- 1. Categories Table
create table if not exists public.cafe_categories (
  id text primary key,
  label text not null,
  description text not null default '',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Menu Items Table
create table if not exists public.menu_items (
  id text primary key,
  name text not null,
  english_name text,
  category_id text not null references public.cafe_categories(id) on delete restrict,
  price numeric(10, 2) not null check (price >= 0),
  description text not null default '',
  available boolean not null default true,
  signature boolean not null default false,
  visual text not null default 'hot-latte',
  image_url text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_menu_items_category on public.menu_items(category_id);

-- 3. Café Settings Table (single row id = 'default')
create table if not exists public.cafe_settings (
  id text primary key default 'default',
  brand_name text not null default 'Stay',
  arabic_name text not null default 'ستاي كافيه',
  status_mode text not null default 'auto' check (status_mode in ('auto', 'open', 'closed')),
  hours_display text not null default 'يومياً · ٩:٠٠ صباحاً – ١٢:٠٠ منتصف الليل',
  hours_short text not null default '٩:٠٠ ص – ١٢:٠٠ ص',
  open_hour integer not null default 9 check (open_hour between 0 and 23),
  close_hour integer not null default 24 check (close_hour between 1 and 24),
  phone text not null default '+966 50 482 1930',
  whatsapp text not null default '966504821930',
  address text not null default 'شارع التحلية، حي العليا، بجانب الحديقة الهادئة',
  city text not null default 'الرياض، المملكة العربية السعودية',
  instagram text not null default '@stay.cafe',
  email text not null default 'hello@staycafe.sa',
  delivery_fee numeric(10, 2) not null default 12 check (delivery_fee >= 0),
  free_delivery_threshold numeric(10, 2) not null default 100 check (free_delivery_threshold >= 0),
  updated_at timestamptz not null default now()
);

-- 4. Incoming Orders Table
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_name text not null,
  customer_phone text not null,
  order_type text not null check (order_type in ('dine-in', 'pickup', 'delivery')),
  table_number text,
  delivery_address text,
  payment_method text not null check (payment_method in ('cash', 'card')),
  items jsonb not null default '[]'::jsonb,
  subtotal numeric(10, 2) not null check (subtotal >= 0),
  delivery_fee numeric(10, 2) not null default 0 check (delivery_fee >= 0),
  total numeric(10, 2) not null check (total >= 0),
  status text not null default 'new' check (status in ('new', 'preparing', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_orders_created_at on public.orders(created_at desc);

-- 5. Table Reservations Table
create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  full_name text not null,
  phone text not null,
  guests integer not null check (guests between 1 and 20),
  reservation_date text not null,
  reservation_time text not null,
  seating text not null check (seating in ('indoor', 'outdoor')),
  notes text not null default '',
  status text not null default 'new' check (status in ('new', 'preparing', 'completed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_reservations_status on public.reservations(status);
create index if not exists idx_reservations_created_at on public.reservations(created_at desc);

-- 6. Automatic updated_at trigger
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists set_updated_at_cafe_categories on public.cafe_categories;
create trigger set_updated_at_cafe_categories
  before update on public.cafe_categories
  for each row execute function public.handle_updated_at();

drop trigger if exists set_updated_at_menu_items on public.menu_items;
create trigger set_updated_at_menu_items
  before update on public.menu_items
  for each row execute function public.handle_updated_at();

drop trigger if exists set_updated_at_cafe_settings on public.cafe_settings;
create trigger set_updated_at_cafe_settings
  before update on public.cafe_settings
  for each row execute function public.handle_updated_at();

drop trigger if exists set_updated_at_orders on public.orders;
create trigger set_updated_at_orders
  before update on public.orders
  for each row execute function public.handle_updated_at();

drop trigger if exists set_updated_at_reservations on public.reservations;
create trigger set_updated_at_reservations
  before update on public.reservations
  for each row execute function public.handle_updated_at();

-- 7. Seed default settings row
insert into public.cafe_settings (id)
values ('default')
on conflict (id) do nothing;

-- =============================================================================
-- Row Level Security (RLS) Policies
-- =============================================================================
alter table public.cafe_categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.cafe_settings enable row level security;
alter table public.orders enable row level security;
alter table public.reservations enable row level security;

-- Public read access for menu catalog & settings
drop policy if exists "Public read cafe_categories" on public.cafe_categories;
create policy "Public read cafe_categories"
  on public.cafe_categories for select using (true);

drop policy if exists "Public read menu_items" on public.menu_items;
create policy "Public read menu_items"
  on public.menu_items for select using (true);

drop policy if exists "Public read cafe_settings" on public.cafe_settings;
create policy "Public read cafe_settings"
  on public.cafe_settings for select using (true);

-- Only the explicitly allowlisted Super Admin may manage catalog & settings.
drop policy if exists "Admin manage cafe_categories" on public.cafe_categories;
create policy "Admin manage cafe_categories"
  on public.cafe_categories for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists "Admin manage menu_items" on public.menu_items;
create policy "Admin manage menu_items"
  on public.menu_items for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists "Admin manage cafe_settings" on public.cafe_settings;
create policy "Admin manage cafe_settings"
  on public.cafe_settings for all
  using (public.is_super_admin())
  with check (public.is_super_admin());

-- Customers can submit orders & reservations publicly; only admins can view/update/delete them
drop policy if exists "Public insert orders" on public.orders;
create policy "Public insert orders"
  on public.orders for insert with check (true);

drop policy if exists "Admin read orders" on public.orders;
create policy "Admin read orders"
  on public.orders for select using (public.is_super_admin());

drop policy if exists "Admin update orders" on public.orders;
create policy "Admin update orders"
  on public.orders for update
  using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists "Admin delete orders" on public.orders;
create policy "Admin delete orders"
  on public.orders for delete using (public.is_super_admin());

drop policy if exists "Public insert reservations" on public.reservations;
create policy "Public insert reservations"
  on public.reservations for insert with check (true);

drop policy if exists "Admin read reservations" on public.reservations;
create policy "Admin read reservations"
  on public.reservations for select using (public.is_super_admin());

drop policy if exists "Admin update reservations" on public.reservations;
create policy "Admin update reservations"
  on public.reservations for update
  using (public.is_super_admin())
  with check (public.is_super_admin());

drop policy if exists "Admin delete reservations" on public.reservations;
create policy "Admin delete reservations"
  on public.reservations for delete using (public.is_super_admin());

-- =============================================================================
-- Optional: Storage Bucket for Menu Images (run in Supabase Dashboard -> Storage or below)
-- =============================================================================
insert into storage.buckets (id, name, public)
values ('menu-images', 'menu-images', true)
on conflict (id) do nothing;

drop policy if exists "Public read menu-images" on storage.objects;
create policy "Public read menu-images"
  on storage.objects for select
  using (bucket_id = 'menu-images');

drop policy if exists "Admin upload menu-images" on storage.objects;
create policy "Admin upload menu-images"
  on storage.objects for insert
  with check (bucket_id = 'menu-images' and public.is_super_admin());

drop policy if exists "Admin update menu-images" on storage.objects;
create policy "Admin update menu-images"
  on storage.objects for update
  using (bucket_id = 'menu-images' and public.is_super_admin())
  with check (bucket_id = 'menu-images' and public.is_super_admin());

drop policy if exists "Admin delete menu-images" on storage.objects;
create policy "Admin delete menu-images"
  on storage.objects for delete
  using (bucket_id = 'menu-images' and public.is_super_admin());
