create extension if not exists btree_gist with schema extensions;

create type public.appointment_status as enum ('pending', 'confirmed', 'completed', 'cancelled', 'no_show');
create type public.staff_role as enum ('owner', 'employee');
create type public.booking_source as enum ('online', 'manual', 'walk_in');
create type public.notification_channel as enum ('email', 'whatsapp', 'push');
create type public.notification_status as enum ('pending', 'sent', 'failed', 'skipped');

create table public.employees (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  photo_url text,
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.staff_role not null default 'employee',
  full_name text,
  employee_id uuid references public.employees (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null check (char_length(name) between 1 and 80),
  description text,
  price_cents int not null check (price_cents >= 0),
  duration_min int not null check (duration_min between 5 and 480),
  image_url text,
  active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.employee_services (
  employee_id uuid not null references public.employees (id) on delete cascade,
  service_id uuid not null references public.services (id) on delete cascade,
  primary key (employee_id, service_id)
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  first_name text not null check (char_length(first_name) between 1 and 60),
  last_name text check (char_length(last_name) <= 80),
  phone text not null unique check (phone ~ '^\+[0-9]{8,15}$'),
  email text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  privacy_accepted_at timestamptz,
  marketing_consent boolean not null default false,
  access_token uuid not null default gen_random_uuid() unique,
  created_at timestamptz not null default now()
);

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  manage_token uuid not null default gen_random_uuid(),
  customer_id uuid not null references public.customers (id) on delete restrict,
  employee_id uuid not null references public.employees (id) on delete restrict,
  service_id uuid not null references public.services (id) on delete restrict,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status public.appointment_status not null default 'pending',
  price_cents int not null check (price_cents >= 0),
  source public.booking_source not null default 'online',
  customer_notes text check (char_length(customer_notes) <= 500),
  internal_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  constraint appointments_no_overlap exclude using gist (
    employee_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  ) where (status in ('pending', 'confirmed', 'completed'))
);
create index appointments_starts_at_idx on public.appointments (starts_at);
create index appointments_customer_idx on public.appointments (customer_id);
create index appointments_service_idx on public.appointments (service_id);
create index appointments_status_idx on public.appointments (status);

create table public.business_hours (
  id uuid primary key default gen_random_uuid(),
  weekday smallint not null check (weekday between 1 and 7),
  opens time not null,
  closes time not null,
  check (closes > opens)
);
create index business_hours_weekday_idx on public.business_hours (weekday);

create table public.employee_schedules (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid not null references public.employees (id) on delete cascade,
  weekday smallint not null check (weekday between 1 and 7),
  opens time not null,
  closes time not null,
  check (closes > opens)
);
create index employee_schedules_emp_idx on public.employee_schedules (employee_id, weekday);

create table public.blocked_dates (
  id uuid primary key default gen_random_uuid(),
  employee_id uuid references public.employees (id) on delete cascade,
  starts_on date not null,
  ends_on date not null,
  reason text,
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on)
);
create index blocked_dates_range_idx on public.blocked_dates (starts_on, ends_on);
create index blocked_dates_emp_idx on public.blocked_dates (employee_id);

create table public.customer_notes (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index customer_notes_customer_idx on public.customer_notes (customer_id);
create index customer_notes_author_idx on public.customer_notes (author_id);

create table public.rewards (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  visits_required int not null check (visits_required > 0),
  discount_percent int check (discount_percent between 1 and 100),
  free_service_id uuid references public.services (id) on delete set null,
  active boolean not null default false,
  created_at timestamptz not null default now()
);
create index rewards_service_idx on public.rewards (free_service_id);

create table public.loyalty_accounts (
  customer_id uuid primary key references public.customers (id) on delete cascade,
  stamps int not null default 0 check (stamps >= 0),
  total_visits int not null default 0 check (total_visits >= 0),
  updated_at timestamptz not null default now()
);

create table public.loyalty_transactions (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id) on delete cascade,
  appointment_id uuid references public.appointments (id) on delete set null,
  reward_id uuid references public.rewards (id) on delete set null,
  stamps_delta int not null,
  reason text,
  created_at timestamptz not null default now()
);
create index loyalty_tx_customer_idx on public.loyalty_transactions (customer_id);
create index loyalty_tx_appointment_idx on public.loyalty_transactions (appointment_id);
create index loyalty_tx_reward_idx on public.loyalty_transactions (reward_id);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid references public.appointments (id) on delete cascade,
  customer_id uuid references public.customers (id) on delete cascade,
  audience text not null check (audience in ('customer', 'owner')),
  kind text not null check (kind in ('booking_confirmed', 'reminder', 'rescheduled', 'cancelled', 'new_booking', 'modified', 'daily_summary')),
  channel public.notification_channel,
  status public.notification_status not null default 'pending',
  scheduled_for timestamptz not null default now(),
  sent_at timestamptz,
  error text,
  created_at timestamptz not null default now()
);
create index notifications_pending_idx on public.notifications (status, scheduled_for);
create index notifications_appointment_idx on public.notifications (appointment_id);
create index notifications_customer_idx on public.notifications (customer_id);

create table public.payment_records (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid unique references public.appointments (id) on delete set null,
  amount_cents int not null check (amount_cents >= 0),
  method text not null default 'cash' check (method in ('cash', 'card', 'bizum', 'other')),
  concept text,
  paid_at timestamptz not null default now(),
  created_by uuid references public.profiles (id) on delete set null
);
create index payment_records_paid_at_idx on public.payment_records (paid_at);
create index payment_records_created_by_idx on public.payment_records (created_by);

create table public.business_settings (
  id smallint primary key default 1 check (id = 1),
  booking_enabled boolean not null default false,
  auto_confirm boolean not null default true,
  timezone text not null default 'Europe/Madrid',
  slot_interval_min int not null default 30 check (slot_interval_min between 5 and 120),
  min_notice_min int not null default 60 check (min_notice_min >= 0),
  max_advance_days int not null default 30 check (max_advance_days between 1 and 365),
  cancel_limit_hours int not null default 2 check (cancel_limit_hours >= 0),
  max_active_bookings_per_phone int not null default 3 check (max_active_bookings_per_phone > 0),
  reminder_hours_before int not null default 24 check (reminder_hours_before >= 0),
  stamps_per_visit int not null default 1,
  updated_at timestamptz not null default now()
);

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger appointments_touch before update on public.appointments
  for each row execute function public.touch_updated_at();
create trigger settings_touch before update on public.business_settings
  for each row execute function public.touch_updated_at();
