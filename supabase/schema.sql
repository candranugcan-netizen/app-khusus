-- Unified Personal Super-App PWA Schema for Supabase
-- Run this in Supabase SQL Editor

-- 1. FAMILY FINANCE
create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  type text not null default 'bank' check (type in ('bank', 'ewallet', 'cash', 'investment')),
  current_balance numeric not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  type text not null check (type in ('income', 'expense')),
  created_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  account_id uuid not null references public.accounts(id) on delete cascade,
  category_id uuid references public.categories(id) on delete set null,
  type text not null check (type in ('income', 'expense')),
  amount numeric not null check (amount > 0),
  description text not null default '',
  transaction_date date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.assets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  category text not null default 'Lainnya',
  current_value numeric not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.liabilities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  remaining_amount numeric not null default 0,
  created_at timestamptz not null default now()
);

-- 2. PURIFIKASI HARTA & ABSENSI
create table if not exists public.purifikasi_settings (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  jam_masuk_std text not null default '08:00',
  jam_pulang_std text not null default '17:00',
  gaji_pokok numeric not null default 5000000,
  hari_kerja int not null default 22,
  updated_at timestamptz not null default now()
);

create table if not exists public.attendance_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  tanggal date not null default current_date,
  jam_masuk text not null,
  jam_pulang text,
  menit_hilang int not null default 0,
  nominal_purifikasi numeric not null default 0,
  status_sedekah text not null default 'Belum' check (status_sedekah in ('Belum', 'Sudah')),
  sedekah_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, tanggal)
);

-- 3. MOTIVO (KENDARAAN)
create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  nama_kendaraan text not null,
  plat_nomor text not null default '-',
  odometer_saat_ini int not null default 0,
  tgl_ganti_oli_terakhir date not null default current_date,
  km_ganti_oli_terakhir int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.maintenance_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  vehicle_id uuid not null references public.vehicles(id) on delete cascade,
  tanggal date not null default current_date,
  jenis_servis text not null,
  odometer int not null default 0,
  biaya numeric not null default 0,
  catatan text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.fuel_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  vehicle_id uuid not null references public.vehicles(id) on delete cascade,
  tanggal date not null default current_date,
  odometer int not null default 0,
  liter numeric not null default 0,
  total_biaya numeric not null default 0,
  created_at timestamptz not null default now()
);

-- 4. STUDY BUDDY
create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  author text not null default '',
  status text not null default 'Sedang Baca' check (status in ('Ingin Baca', 'Sedang Baca', 'Selesai')),
  current_page int not null default 0,
  total_pages int not null default 100,
  notes text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.kajian (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  ustadz text not null default '',
  tanggal date not null default current_date,
  lokasi text not null default '',
  summary text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.quotes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  quote_text text not null,
  source text not null default '',
  category text not null default 'Umum',
  created_at timestamptz not null default now()
);

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  content text not null default '',
  note_type text not null default 'idea' check (note_type in ('todo', 'idea')),
  is_done boolean not null default false,
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high')),
  category text not null default 'Umum',
  due_date date,
  created_at timestamptz not null default now()
);

-- ENABLE ROW LEVEL SECURITY & POLICIES
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'accounts', 'categories', 'transactions', 'assets', 'liabilities',
    'purifikasi_settings', 'attendance_logs',
    'vehicles', 'maintenance_logs', 'fuel_logs',
    'books', 'kajian', 'quotes', 'notes'
  ]
  loop
    execute format('alter table public.%I enable row level security;', tbl);
    execute format('drop policy if exists "Users manage own %I" on public.%I;', tbl, tbl);
    execute format(
      'create policy "Users manage own %I" on public.%I for all using (auth.uid() = user_id) with check (auth.uid() = user_id);',
      tbl, tbl
    );
  end loop;
end $$;
