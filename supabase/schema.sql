-- ZÉRISE (zerise.in) — SUPABASE SCHEMA & RLS POLICIES
-- Run this entire script in your Supabase Dashboard -> SQL Editor

-- 1. Products (Both Curated Picks & Zérise Products)
create table if not exists public.products (
  id uuid default gen_random_uuid() primary key,
  product_code text unique not null,          -- e.g. 'ZR-001' (on ALL products)
  product_type text not null check (product_type in ('affiliate', 'resell')),
  platform text check (platform in ('myntra', 'meesho') or platform is null),
  title text not null,
  description text,
  original_price integer not null,            -- Displayed crossed out
  discounted_price integer not null,          -- Displayed final price
  image_urls text[] not null default '{}',    -- Direct image URLs (0MB storage!)
  sizes text[] default '{}',                  -- Used for affiliate items
  affiliate_url text,                         -- Used for 'Buy It' button
  tryon_enabled boolean default true,
  buy_clicks integer default 0,               -- Tracks Buy It / WhatsApp clicks
  tryon_count integer default 0,
  is_active boolean default true,
  created_at timestamptz default now()
);

-- 2. User Profiles (Customers & Admin role flag)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  email text,
  role text default 'user',                   -- 'user' | 'admin'
  referral_code text unique not null,
  referred_by text,
  referral_count integer default 0,
  verified_purchases integer default 0,
  daily_tries_used integer default 0,
  daily_limit integer default 10,             -- 10 for logged-in users
  bonus_tries integer default 0,
  last_login_date date default current_date,
  last_reset_date date default current_date
);

-- 3. Global Settings (Controlled by Admin)
create table if not exists public.site_settings (
  id integer primary key default 1,
  whatsapp_number text not null,              -- Format: '91XXXXXXXXXX'
  global_daily_tryon_cap integer default 100,
  global_tryons_today integer default 0,
  is_tryon_enabled boolean default true,
  last_reset_date date default current_date
);

-- Seed initial site_settings row
insert into public.site_settings (id, whatsapp_number, global_daily_tryon_cap, global_tryons_today, is_tryon_enabled)
values (1, '919188631390', 100, 0, true)
on conflict (id) do nothing;

-- 4. Sales & Inquiries Log (Tracked by Admin)
create table if not exists public.sales_log (
  id uuid default gen_random_uuid() primary key,
  product_id uuid references public.products(id) on delete set null,
  user_id uuid references public.profiles(id) on delete set null,
  order_type text not null,                   -- 'resell' | 'affiliate_verified'
  amount integer not null,
  status text default 'pending',              -- 'pending' | 'completed'
  created_at timestamptz default now()
);

-- 5. Privacy Receipt Logs (60s Auto-Delete Verification)
create table if not exists public.tryon_deletion_logs (
  receipt_id text primary key,                -- e.g. 'ZR-DEL-849201'
  user_id uuid references public.profiles(id) on delete set null,
  deleted_at timestamptz default now(),
  status text default 'PERMANENTLY_WIPED'
);

-- Enable Row Level Security (RLS) on all tables
alter table public.products enable row level security;
alter table public.profiles enable row level security;
alter table public.site_settings enable row level security;
alter table public.sales_log enable row level security;
alter table public.tryon_deletion_logs enable row level security;

-- Helper function: strict Admin email lock
create or replace function public.is_zerise_admin()
returns boolean
language sql
security definer
stable
as $$
  select coalesce((auth.jwt() ->> 'email') in ('shanmaxshaji@gmail.com', 'zerise.in@gmail.com'), false);
$$;

-- Public Read Policies
create policy "Public read active products"
  on public.products for select
  using (is_active = true or public.is_zerise_admin());

create policy "Public read privacy receipts"
  on public.tryon_deletion_logs for select
  using (true);

create policy "Public read site settings"
  on public.site_settings for select
  using (true);

-- User Profile Policies
create policy "Users read own profile or admin reads all"
  on public.profiles for select
  using (auth.uid() = id or public.is_zerise_admin());

create policy "Users update own profile"
  on public.profiles for update
  using (auth.uid() = id or public.is_zerise_admin());

-- Admin-Only Write Policies
create policy "Admin full access products"
  on public.products for all
  using (public.is_zerise_admin())
  with check (public.is_zerise_admin());

create policy "Admin update site settings"
  on public.site_settings for all
  using (public.is_zerise_admin())
  with check (public.is_zerise_admin());

create policy "Admin full access sales log"
  on public.sales_log for all
  using (public.is_zerise_admin())
  with check (public.is_zerise_admin());

create policy "Admin insert privacy receipts"
  on public.tryon_deletion_logs for insert
  with check (public.is_zerise_admin() or auth.uid() = user_id);

-- Auto-create profile with unique ZR-XXXX referral code on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $$
declare
  new_code text;
  ref_code text;
  is_admin boolean;
begin
  new_code := 'ZR-' || upper(substr(md5(new.id::text || clock_timestamp()::text), 1, 4));
  ref_code := nullif(trim(new.raw_user_meta_data ->> 'referred_by'), '');
  is_admin := new.email in ('shanmaxshaji@gmail.com', 'zerise.in@gmail.com');

  insert into public.profiles (id, email, role, referral_code, referred_by)
  values (
    new.id,
    new.email,
    case when is_admin then 'admin' else 'user' end,
    new_code,
    ref_code
  )
  on conflict (id) do nothing;

  -- Award referral count & +5 bonus tries every 5 referred friends
  if ref_code is not null then
    update public.profiles
    set
      referral_count = referral_count + 1,
      bonus_tries = case
        when (referral_count + 1) % 5 = 0 then bonus_tries + 5
        else bonus_tries
      end
    where referral_code = ref_code;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
