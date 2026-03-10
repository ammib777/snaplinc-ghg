-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Clients table
create table if not exists public.clients (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  industry text,
  country text,
  currency text not null default 'USD',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid not null references auth.users(id)
);

-- Reporting years table
create table if not exists public.reporting_years (
  id uuid primary key default uuid_generate_v4(),
  client_id uuid not null references public.clients(id) on delete cascade,
  year integer not null check (year >= 1990 and year <= 2100),
  status text not null default 'draft' check (status in ('draft', 'in_review', 'verified', 'published')),
  base_year boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(client_id, year)
);

-- Facilities table
create table if not exists public.facilities (
  id uuid primary key default uuid_generate_v4(),
  client_id uuid not null references public.clients(id) on delete cascade,
  name text not null,
  address text,
  country text,
  state_region text,
  grid_region text,
  facility_type text,
  created_at timestamptz not null default now()
);

-- Emissions entries table
create table if not exists public.entries (
  id uuid primary key default uuid_generate_v4(),
  client_id uuid not null references public.clients(id) on delete cascade,
  reporting_year_id uuid not null references public.reporting_years(id) on delete cascade,
  facility_id uuid references public.facilities(id) on delete set null,
  scope smallint not null check (scope in (1, 2, 3)),
  category text not null,
  subcategory text,
  description text not null,
  quantity numeric not null,
  unit text not null,
  factor_id text not null,
  factor_value numeric not null,
  factor_unit text not null,
  co2e_kg numeric not null,
  source_file text,
  source_row integer,
  classification_confidence numeric check (classification_confidence >= 0 and classification_confidence <= 1),
  verification_status text not null default 'pending' check (verification_status in ('pending', 'approved', 'flagged', 'excluded')),
  verified_by uuid references auth.users(id),
  verified_at timestamptz,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid not null references auth.users(id),
  metadata jsonb
);

-- Indexes
create index if not exists entries_client_id_idx on public.entries(client_id);
create index if not exists entries_reporting_year_id_idx on public.entries(reporting_year_id);
create index if not exists entries_scope_idx on public.entries(scope);
create index if not exists entries_category_idx on public.entries(category);
create index if not exists entries_verification_status_idx on public.entries(verification_status);
create index if not exists facilities_client_id_idx on public.facilities(client_id);
create index if not exists reporting_years_client_id_idx on public.reporting_years(client_id);

-- Updated at trigger
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger clients_updated_at before update on public.clients
  for each row execute function public.handle_updated_at();

create trigger reporting_years_updated_at before update on public.reporting_years
  for each row execute function public.handle_updated_at();

create trigger entries_updated_at before update on public.entries
  for each row execute function public.handle_updated_at();

-- Row Level Security
alter table public.clients enable row level security;
alter table public.reporting_years enable row level security;
alter table public.facilities enable row level security;
alter table public.entries enable row level security;

-- RLS Policies: users can only access data they created or are assigned to
-- For a team tool, all authenticated users see all data (adjust per org needs)
create policy "Authenticated users can view clients" on public.clients
  for select using (auth.role() = 'authenticated');

create policy "Authenticated users can insert clients" on public.clients
  for insert with check (auth.role() = 'authenticated');

create policy "Authenticated users can update clients" on public.clients
  for update using (auth.role() = 'authenticated');

create policy "Authenticated users can delete clients" on public.clients
  for delete using (auth.uid() = created_by);

-- Reporting years policies
create policy "Authenticated users can view reporting_years" on public.reporting_years
  for select using (auth.role() = 'authenticated');

create policy "Authenticated users can insert reporting_years" on public.reporting_years
  for insert with check (auth.role() = 'authenticated');

create policy "Authenticated users can update reporting_years" on public.reporting_years
  for update using (auth.role() = 'authenticated');

create policy "Authenticated users can delete reporting_years" on public.reporting_years
  for delete using (auth.role() = 'authenticated');

-- Facilities policies
create policy "Authenticated users can view facilities" on public.facilities
  for select using (auth.role() = 'authenticated');

create policy "Authenticated users can insert facilities" on public.facilities
  for insert with check (auth.role() = 'authenticated');

create policy "Authenticated users can update facilities" on public.facilities
  for update using (auth.role() = 'authenticated');

create policy "Authenticated users can delete facilities" on public.facilities
  for delete using (auth.role() = 'authenticated');

-- Entries policies
create policy "Authenticated users can view entries" on public.entries
  for select using (auth.role() = 'authenticated');

create policy "Authenticated users can insert entries" on public.entries
  for insert with check (auth.role() = 'authenticated');

create policy "Authenticated users can update entries" on public.entries
  for update using (auth.role() = 'authenticated');

create policy "Authenticated users can delete entries" on public.entries
  for delete using (auth.role() = 'authenticated');
