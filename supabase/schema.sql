
-- ============================================================
-- LARAZH STORE GAMING - FULL DATABASE SCHEMA (V2)
-- ============================================================

-- 1. TABLES

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'customer'
    check (role in ('customer','admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text default '',
  price integer not null default 0,
  discount_price integer,
  category_id uuid references public.categories(id) on delete set null,
  image_url text,
  stock integer not null default 0,
  is_active boolean not null default true,
  is_sample boolean not null default false,
  rating numeric(2,1),
  sold integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.store_settings (
  id integer primary key default 1 check (id = 1),
  store_name text not null default 'LARAZH STORE GAMING',
  store_description text default '',
  whatsapp_number text not null default '6280000000000',
  qris_image_url text,
  payment_accounts jsonb not null default '[]'::jsonb,
  socials jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_name text not null,
  roblox_username text,
  whatsapp text not null,
  payment_method text not null
    check (payment_method in ('QRIS','DANA','TRANSFER')),
  total integer not null default 0,
  order_status text not null default 'pending'
    check (order_status in ('pending','processing','completed','cancelled')),
  payment_status text not null default 'pending'
    check (payment_status in ('pending','verified','rejected')),
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  price integer not null,
  quantity integer not null,
  subtotal integer not null
);

create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  message text not null,
  rating integer not null default 5
    check (rating between 1 and 5),
  is_visible boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. FUNCTIONS

create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.decrement_stock(p_id uuid, p_qty int)
returns void
language sql security definer
set search_path = public
as $$
  update public.products
  set stock = greatest(0, stock - p_qty),
      sold = sold + p_qty
  where id = p_id;
$$;

create or replace function public.increment_stock(p_id uuid, p_qty int)
returns void
language sql security definer
set search_path = public
as $$
  update public.products
  set stock = stock + p_qty
  where id = p_id;
$$;

-- 3. ENABLE RLS

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.store_settings enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.testimonials enable row level security;

-- 4. POLICIES

drop policy if exists "profiles_read_own" on public.profiles;
create policy "profiles_read_own"
on public.profiles for select
using (auth.uid() = id or public.is_admin());

drop policy if exists "categories_public_read" on public.categories;
create policy "categories_public_read"
on public.categories for select using (true);

drop policy if exists "categories_admin_all" on public.categories;
create policy "categories_admin_all"
on public.categories for all
using (public.is_admin()) with check (public.is_admin());

drop policy if exists "products_public_read" on public.products;
create policy "products_public_read"
on public.products for select
using (is_active = true or public.is_admin());

drop policy if exists "products_admin_all" on public.products;
create policy "products_admin_all"
on public.products for all
using (public.is_admin()) with check (public.is_admin());

drop policy if exists "settings_public_read" on public.store_settings;
create policy "settings_public_read"
on public.store_settings for select using (true);

drop policy if exists "settings_admin_all" on public.store_settings;
create policy "settings_admin_all"
on public.store_settings for all
using (public.is_admin()) with check (public.is_admin());

drop policy if exists "orders_admin_all" on public.orders;
create policy "orders_admin_all"
on public.orders for all
using (public.is_admin()) with check (public.is_admin());

drop policy if exists "order_items_admin_all" on public.order_items;
create policy "order_items_admin_all"
on public.order_items for all
using (public.is_admin()) with check (public.is_admin());

drop policy if exists "testimonials_public_read" on public.testimonials;
create policy "testimonials_public_read"
on public.testimonials for select
using (is_visible = true or public.is_admin());

drop policy if exists "testimonials_admin_all" on public.testimonials;
create policy "testimonials_admin_all"
on public.testimonials for all
using (public.is_admin()) with check (public.is_admin());

-- 5. PUBLIC ORDER STATUS VIEW

create or replace view public.order_status_public as
select order_number, total, order_status, payment_status, created_at
from public.orders;

grant select on public.order_status_public to anon, authenticated;

-- 6. STORAGE BUCKETS

insert into storage.buckets (id, name, public)
values ('products','products', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('settings','settings', true)
on conflict (id) do nothing;

drop policy if exists "media_public_read" on storage.objects;
create policy "media_public_read"
on storage.objects for select
using (bucket_id in ('products','settings'));

drop policy if exists "media_admin_insert" on storage.objects;
create policy "media_admin_insert"
on storage.objects for insert
with check (
  bucket_id in ('products','settings') and public.is_admin()
);

drop policy if exists "media_admin_update" on storage.objects;
create policy "media_admin_update"
on storage.objects for update
using (
  bucket_id in ('products','settings') and public.is_admin()
);

drop policy if exists "media_admin_delete" on storage.objects;
create policy "media_admin_delete"
on storage.objects for delete
using (
  bucket_id in ('products','settings') and public.is_admin()
);

-- 7. SAMPLE CATEGORIES

insert into public.categories (name, slug) values
('Robux', 'robux'),
('Produk Roblox Lainnya', 'roblox-lainnya'),
('Fish It Items', 'fish-it-items'),
('Fish It Boosting', 'fish-it-boosting'),
('Paket Layanan Fish It', 'paket-fish-it')
on conflict (slug) do nothing;

-- 8. STORE SETTINGS

insert into public.store_settings
(id, store_name, store_description, whatsapp_number)
values (
  1,
  'LARAZH STORE GAMING',
  'Toko digital gaming premium untuk semua kebutuhan Roblox Anda: Robux, item Fish It, dan jasa boosting.',
  '6280000000000'
)
on conflict (id) do nothing;

-- 9. SAMPLE PRODUCTS

insert into public.products
(name, slug, description, price, discount_price, category_id, stock, is_sample, rating, sold)
values
('Robux 100 R$', 'sample-robux-100',
 'Paket 100 Robux. [DATA CONTOH].', 15000, null,
 (select id from public.categories where slug='robux'), 50, true, 5.0, 120),

('Robux 400 R$', 'sample-robux-400',
 'Paket 400 Robux. [DATA CONTOH].', 55000, null,
 (select id from public.categories where slug='robux'), 40, true, 4.9, 98),

('Robux 800 R$', 'sample-robux-800',
 'Paket 800 Robux. [DATA CONTOH].', 105000, null,
 (select id from public.categories where slug='robux'), 30, true, 4.9, 76),

('Robux 1.700 R$', 'sample-robux-1700',
 'Paket 1.700 Robux. [DATA CONTOH].', 215000, 205000,
 (select id from public.categories where slug='robux'), 25, true, 5.0, 64),

('Robux 4.500 R$', 'sample-robux-4500',
 'Paket 4.500 Robux. [DATA CONTOH].', 550000, 525000,
 (select id from public.categories where slug='robux'), 10, true, 5.0, 41),

('Gamepass Donasi Custom', 'sample-gamepass-custom',
 'Gamepass custom. [DATA CONTOH].', 10000, null,
 (select id from public.categories where slug='roblox-lainnya'), 99, true, 4.8, 33),

('Fish It - 1 Juta Coins', 'sample-fishit-1m-coins',
 '1.000.000 coins Fish It. [DATA CONTOH].', 25000, null,
 (select id from public.categories where slug='fish-it-items'), 35, true, 4.9, 87),

('Fish It - Secret Fish Random', 'sample-fishit-secret-random',
 '1x Secret fish random. [DATA CONTOH].', 35000, null,
 (select id from public.categories where slug='fish-it-items'), 20, true, 4.8, 52),

('Fish It - Boosting Farm Coins (2 Jam)', 'sample-fishit-boost-2h',
 'Jasa farming coins selama 2 jam. [DATA CONTOH].', 30000, null,
 (select id from public.categories where slug='fish-it-boosting'), 15, true, 4.9, 47),

('Fish It - Paket Bundling Starter', 'sample-fishit-starter-bundle',
 'Bundling coins + fish random + boosting. [DATA CONTOH].', 75000, 65000,
 (select id from public.categories where slug='paket-fish-it'), 12, true, 5.0, 29)
on conflict (slug) do nothing;
