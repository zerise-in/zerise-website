-- ZÉRISE (zerise.in) — V2 E-COMMERCE SCHEMA, MIGRATIONS & STRICT DUAL-ADMIN RLS
-- Safe to run multiple times in Supabase SQL Editor.

-- 1. Products Table (Full E-Commerce Columns)
create table if not exists public.products (
  id uuid default gen_random_uuid() primary key,
  product_code text unique not null,
  product_type text not null check (product_type in ('affiliate', 'resell')),
  platform text check (platform in ('myntra', 'meesho') or platform is null),
  title text not null,
  caption text,
  description text,
  category text not null default 'Shirts',
  sub_category text,
  gender text default 'Unisex',
  fit_type text,
  fabric text,
  color_tag text,
  color_variants jsonb default '[]'::jsonb,
  occasion text,
  care_instructions text,
  shipping_note text,
  highlights text[] default '{}',
  original_price integer not null,
  discounted_price integer not null,
  image_urls text[] not null default '{}',
  sizes text[] default '{}',
  affiliate_url text,
  tryon_enabled boolean default true,
  is_featured boolean default false,
  is_new_drop boolean default true,
  buy_clicks integer default 0,
  tryon_count integer default 0,
  is_active boolean default true,
  created_at timestamptz default now()
);

-- Safe column migrations if products already existed from V1
alter table public.products
  add column if not exists caption text,
  add column if not exists category text not null default 'Shirts',
  add column if not exists sub_category text,
  add column if not exists gender text default 'Unisex',
  add column if not exists fit_type text,
  add column if not exists fabric text,
  add column if not exists color_tag text,
  add column if not exists color_variants jsonb default '[]'::jsonb,
  add column if not exists occasion text,
  add column if not exists care_instructions text,
  add column if not exists shipping_note text,
  add column if not exists highlights text[] default '{}',
  add column if not exists is_featured boolean default false,
  add column if not exists is_new_drop boolean default true;

create index if not exists idx_products_category on public.products(category);
create index if not exists idx_products_code on public.products(product_code);

-- 2. Profiles Table (Includes New User Referral Claim Tracking)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text,
  role text default 'user',
  referral_code text unique not null,
  referred_by text,
  referral_claimed boolean default false,
  referral_count integer default 0,
  bonus_credits integer default 0,
  bonus_tries integer default 0,
  verified_purchases integer default 0,
  daily_tries_used integer default 0,
  daily_limit integer default 10,
  last_login_date date default current_date,
  last_reset_date date default current_date,
  created_at timestamptz default now()
);

alter table public.profiles
  add column if not exists referral_claimed boolean default false,
  add column if not exists bonus_credits integer default 0,
  add column if not exists created_at timestamptz default now();

-- 3. Global Settings
create table if not exists public.site_settings (
  id integer primary key default 1,
  whatsapp_number text not null,
  global_daily_tryon_cap integer default 100,
  global_tryons_today integer default 0,
  is_tryon_enabled boolean default true,
  last_reset_date date default current_date
);

insert into public.site_settings (id, whatsapp_number, global_daily_tryon_cap, global_tryons_today, is_tryon_enabled)
values (1, '919188631390', 100, 0, true)
on conflict (id) do nothing;

-- 4. Sales & Inquiries Log
create table if not exists public.sales_log (
  id uuid default gen_random_uuid() primary key,
  product_id uuid references public.products(id) on delete set null,
  user_id uuid references public.profiles(id) on delete set null,
  order_type text not null,
  amount integer not null,
  status text default 'pending',
  created_at timestamptz default now()
);

-- 5. Privacy Receipt Logs
create table if not exists public.tryon_deletion_logs (
  receipt_id text primary key,
  user_id uuid references public.profiles(id) on delete set null,
  deleted_at timestamptz default now(),
  status text default 'PERMANENTLY_WIPED'
);

-- Enable RLS
alter table public.products enable row level security;
alter table public.profiles enable row level security;
alter table public.site_settings enable row level security;
alter table public.sales_log enable row level security;
alter table public.tryon_deletion_logs enable row level security;

-- Helper: Strict Dual-Email Admin Lock
create or replace function public.is_zerise_admin()
returns boolean
language sql
security definer
stable
as $$
  select coalesce(lower(auth.jwt() ->> 'email') in ('shanmaxshaji@gmail.com', 'zerise.in@gmail.com'), false);
$$;

-- Public / Customer Read Policies
drop policy if exists "Public read active products" on public.products;
create policy "Public read active products" on public.products
  for select using (is_active = true or public.is_zerise_admin());

drop policy if exists "Public read site settings" on public.site_settings;
create policy "Public read site settings" on public.site_settings
  for select using (true);

drop policy if exists "Public read privacy receipts" on public.tryon_deletion_logs;
create policy "Public read privacy receipts" on public.tryon_deletion_logs
  for select using (true);

drop policy if exists "Users read own profile" on public.profiles;
drop policy if exists "Users read own profile or admin reads all" on public.profiles;
create policy "Users read own profile or admin reads all" on public.profiles
  for select using (auth.uid() = id or public.is_zerise_admin());

drop policy if exists "Users insert own profile" on public.profiles;
create policy "Users insert own profile" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "Users update own profile" on public.profiles;
create policy "Users update own profile" on public.profiles
  for update using (auth.uid() = id or public.is_zerise_admin());

-- Strict Dual-Email Admin Policies
drop policy if exists "Admin full access products" on public.products;
drop policy if exists "Dual admin full access products" on public.products;
create policy "Dual admin full access products" on public.products
  for all using (public.is_zerise_admin())
  with check (public.is_zerise_admin());

drop policy if exists "Admin update site settings" on public.site_settings;
drop policy if exists "Dual admin full access site_settings" on public.site_settings;
create policy "Dual admin full access site_settings" on public.site_settings
  for all using (public.is_zerise_admin())
  with check (public.is_zerise_admin());

drop policy if exists "Admin full access sales log" on public.sales_log;
drop policy if exists "Dual admin full access sales_log" on public.sales_log;
create policy "Dual admin full access sales_log" on public.sales_log
  for all using (public.is_zerise_admin())
  with check (public.is_zerise_admin());

drop policy if exists "Admin insert privacy receipts" on public.tryon_deletion_logs;
create policy "Admin insert privacy receipts" on public.tryon_deletion_logs
  for insert with check (public.is_zerise_admin() or auth.uid() = user_id);

-- Auto-create profile with unique ZR-XXXX referral code on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $$
declare
  new_code text;
  is_admin boolean;
begin
  new_code := 'ZR-' || upper(substr(md5(new.id::text || clock_timestamp()::text), 1, 4));
  is_admin := lower(new.email) in ('shanmaxshaji@gmail.com', 'zerise.in@gmail.com');

  insert into public.profiles (id, email, role, referral_code)
  values (
    new.id,
    new.email,
    case when is_admin then 'admin' else 'user' end,
    new_code
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Atomic Referral Claim RPC (Prevents self-referral & double claims)
create or replace function public.claim_referral_code(p_code text)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_user_id uuid := auth.uid();
  v_my_profile public.profiles%rowtype;
  v_referrer_id uuid;
begin
  if v_user_id is null then
    return jsonb_build_object('success', false, 'error', 'Not authenticated');
  end if;

  select * into v_my_profile from public.profiles where id = v_user_id;
  if v_my_profile.id is null then
    return jsonb_build_object('success', false, 'error', 'Profile not found');
  end if;

  if v_my_profile.referral_claimed then
    return jsonb_build_object('success', false, 'error', 'Referral code already claimed');
  end if;

  if upper(trim(p_code)) = upper(v_my_profile.referral_code) then
    return jsonb_build_object('success', false, 'error', 'You cannot use your own referral code');
  end if;

  select id into v_referrer_id from public.profiles where upper(referral_code) = upper(trim(p_code));
  if v_referrer_id is null then
    return jsonb_build_object('success', false, 'error', 'Invalid referral code');
  end if;

  update public.profiles
    set referral_claimed = true,
        referred_by = upper(trim(p_code)),
        bonus_credits = coalesce(bonus_credits, 0) + 5
    where id = v_user_id;

  update public.profiles
    set referral_count = coalesce(referral_count, 0) + 1
    where id = v_referrer_id;

  return jsonb_build_object('success', true, 'bonus_added', 5);
end;
$$;

-- ================================================================================
-- ADDITIVE WISHLINK CART-MAX UPGRADE (Live Sales, Complete the Fit, Link Guard)
-- ================================================================================

create table if not exists live_sales (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  subtitle text,
  platform text not null,                   -- 'myntra' | 'meesho'
  wishlink_url text not null,
  badge_text text default 'LIVE SALE',
  banner_image_url text,
  click_count integer default 0,
  link_status text default 'healthy',       -- 'healthy' | 'check_needed' | 'broken'
  last_checked_at timestamptz,
  sort_order integer default 0,
  is_active boolean default true,
  created_at timestamptz default now()
);

alter table live_sales enable row level security;

drop policy if exists "Public read active live_sales" on live_sales;
create policy "Public read active live_sales"
  on live_sales for select
  using (is_active = true);

drop policy if exists "Admin full access live_sales" on live_sales;
create policy "Admin full access live_sales"
  on live_sales for all
  using (auth.jwt() ->> 'email' in ('shanmaxshaji@gmail.com', 'zerise.in@gmail.com'))
  with check (auth.jwt() ->> 'email' in ('shanmaxshaji@gmail.com', 'zerise.in@gmail.com'));

alter table products
  add column if not exists pair_with_codes text[] default '{}',
  add column if not exists link_status text default 'healthy',
  add column if not exists last_checked_at timestamptz,
  add column if not exists last_check_code integer;

create table if not exists click_events (
  id uuid default gen_random_uuid() primary key,
  target_type text not null,                -- 'product' | 'live_sale' | 'bundle_item'
  target_id uuid not null,
  product_code text,
  source_context text,                      -- 'homepage' | 'pdp' | 'complete_the_fit' | 'sale_strip'
  created_at timestamptz default now()
);

alter table click_events enable row level security;

drop policy if exists "Allow public insert click_events" on click_events;
create policy "Allow public insert click_events"
  on click_events for insert
  with check (true);

drop policy if exists "Admin read click_events" on click_events;
create policy "Admin read click_events"
  on click_events for select
  using (auth.jwt() ->> 'email' in ('shanmaxshaji@gmail.com', 'zerise.in@gmail.com'));

-- ================================================================================
-- TOP-HANGING EVENT DECORATIONS & CUSTOM EVENT BUILDER
-- ================================================================================

alter table site_settings
  add column if not exists active_hanging text default 'none',
  add column if not exists custom_hanging_text text,
  add column if not exists custom_hanging_colors text[] default array['#D4AF37', '#FFFFFF', '#0A0A0A'],
  add column if not exists custom_hanging_style text default 'bunting';

-- Independent toggles for Logo Santa Hat, Snowfall Effect, and Hanging 2027
alter table site_settings
  add column if not exists show_santa_hat boolean default false,
  add column if not exists show_snowfall boolean default false,
  add column if not exists show_2027 boolean default false;

-- ================================================================================
-- HOMEPAGE PROMO BANNERS CAROUSEL + BANNERS STORAGE BUCKET
-- ================================================================================

create table if not exists promo_banners (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  image_url text not null,
  cta_link text not null default '/shop/all',
  display_order int not null default 1,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table promo_banners enable row level security;

drop policy if exists "Public read active promo_banners" on promo_banners;
create policy "Public read active promo_banners"
  on promo_banners for select
  using (is_active = true);

drop policy if exists "Admin manage promo_banners" on promo_banners;
create policy "Admin manage promo_banners"
  on promo_banners for all
  using (auth.jwt() ->> 'email' in ('shanmaxshaji@gmail.com', 'zerise.in@gmail.com'))
  with check (auth.jwt() ->> 'email' in ('shanmaxshaji@gmail.com', 'zerise.in@gmail.com'));

insert into storage.buckets (id, name, public)
values ('banners', 'banners', true)
on conflict (id) do nothing;

drop policy if exists "Public read banners bucket" on storage.objects;
create policy "Public read banners bucket"
  on storage.objects for select
  using (bucket_id = 'banners');

drop policy if exists "Admin manage banners bucket" on storage.objects;
create policy "Admin manage banners bucket"
  on storage.objects for all
  using (
    bucket_id = 'banners'
    and auth.jwt() ->> 'email' in ('shanmaxshaji@gmail.com', 'zerise.in@gmail.com')
  )
  with check (
    bucket_id = 'banners'
    and auth.jwt() ->> 'email' in ('shanmaxshaji@gmail.com', 'zerise.in@gmail.com')
  );
