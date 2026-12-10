alter table public.customers alter column phone drop not null;

create table public.login_attempts (
  id bigint generated always as identity primary key,
  phone text not null,
  ok boolean not null,
  created_at timestamptz not null default now()
);
create index login_attempts_phone_idx on public.login_attempts (phone, created_at);
alter table public.login_attempts enable row level security;
create policy login_attempts_staff_read on public.login_attempts for select to authenticated using ((select public.is_staff()));

create or replace function public.normalize_phone(p text)
returns text language sql immutable set search_path = '' as $$
  select case
    when x ~ '^[6789][0-9]{8}$' then '+34' || x
    when x ~ '^00[0-9]{8,15}$' then '+' || substr(x, 3)
    else x
  end
  from (select regexp_replace(coalesce(p, ''), '[\s\-\.()]', '', 'g') as x) t;
$$;

-- Acceso de cliente: nombre exacto + teléfono exacto. Máximo 5 fallos por teléfono cada 15 minutos.
create or replace function public.customer_login(p_name text, p_phone text)
returns json language plpgsql volatile security definer set search_path = '' as $$
declare
  v_phone text := public.normalize_phone(p_phone);
  v_name text := lower(btrim(coalesce(p_name, '')));
  c public.customers;
begin
  if v_phone !~ '^\+[0-9]{8,15}$' or v_name = '' then
    return json_build_object('error', 'INVALID_LOGIN');
  end if;
  if (select count(*) from public.login_attempts a
      where a.phone = v_phone and not a.ok and a.created_at > now() - interval '15 minutes') >= 5 then
    return json_build_object('error', 'TOO_MANY_ATTEMPTS');
  end if;

  select * into c from public.customers cu
  where cu.phone = v_phone
    and (lower(btrim(cu.first_name)) = v_name
      or lower(btrim(cu.first_name || ' ' || coalesce(cu.last_name, ''))) = v_name);

  insert into public.login_attempts (phone, ok) values (v_phone, c.id is not null);
  if c.id is null then
    return json_build_object('error', 'INVALID_LOGIN');
  end if;
  return json_build_object('token', c.access_token, 'first_name', c.first_name);
end $$;

create or replace function public.get_my_account(p_token uuid)
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'first_name', c.first_name,
    'last_name', c.last_name,
    'phone', c.phone,
    'stamps', coalesce((select la.stamps from public.loyalty_accounts la where la.customer_id = c.id), 0),
    'total_visits', coalesce((select la.total_visits from public.loyalty_accounts la where la.customer_id = c.id), 0),
    'rewards', coalesce((select json_agg(json_build_object('name', r.name, 'description', r.description, 'visits_required', r.visits_required) order by r.visits_required)
                         from public.rewards r where r.active), '[]'::json),
    'appointments', coalesce((
      select json_agg(json_build_object(
        'code', a.code, 'status', a.status, 'starts_at', a.starts_at, 'price_cents', a.price_cents,
        'service', sv.name, 'employee', e.name,
        'can_cancel', a.status in ('pending', 'confirmed') and a.starts_at - make_interval(hours => s.cancel_limit_hours) > now()
      ) order by a.starts_at desc)
      from public.appointments a
      join public.services sv on sv.id = a.service_id
      join public.employees e on e.id = a.employee_id
      where a.customer_id = c.id), '[]'::json),
    'cancel_limit_hours', s.cancel_limit_hours)
  from public.customers c cross join public.business_settings s
  where c.access_token = p_token;
$$;

create or replace function public.cancel_my_booking(p_token uuid, p_code text)
returns json language plpgsql volatile security definer set search_path = '' as $$
declare
  appt public.appointments;
begin
  select a.* into appt from public.appointments a
  join public.customers c on c.id = a.customer_id
  where c.access_token = p_token and a.code = upper(p_code);
  if appt.id is null then raise exception 'NOT_FOUND'; end if;
  return public.cancel_booking(appt.code, appt.manage_token);
end $$;

-- Primer usuario registrado en el panel = propietario. Después nadie más puede reclamarlo.
create or replace function public.claim_owner(p_name text)
returns boolean language plpgsql volatile security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then raise exception 'NOT_AUTHENTICATED'; end if;
  perform pg_advisory_xact_lock(778899);
  if exists (select 1 from public.profiles) then return false; end if;
  insert into public.profiles (id, role, full_name, employee_id)
  values ((select auth.uid()), 'owner', nullif(btrim(coalesce(p_name, '')), ''),
          (select e.id from public.employees e order by e.sort_order limit 1));
  return true;
end $$;

create or replace function public.admin_create_appointment(
  p_service_id uuid, p_employee_id uuid, p_starts_at timestamptz,
  p_first_name text, p_last_name text, p_phone text, p_notes text, p_source public.booking_source
) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare
  sv public.services;
  cust_id uuid;
  appt public.appointments;
  v_first text := btrim(coalesce(p_first_name, ''));
  v_last text := nullif(btrim(coalesce(p_last_name, '')), '');
  v_phone text := nullif(public.normalize_phone(p_phone), '');
begin
  if not public.is_staff() then raise exception 'FORBIDDEN'; end if;
  if char_length(v_first) < 1 or char_length(v_first) > 60 then raise exception 'INVALID_NAME'; end if;
  if v_phone is not null and v_phone !~ '^\+[0-9]{8,15}$' then raise exception 'INVALID_PHONE'; end if;
  select * into sv from public.services where id = p_service_id;
  if sv.id is null then raise exception 'SERVICE_UNAVAILABLE'; end if;

  if v_phone is not null then
    insert into public.customers (first_name, last_name, phone)
    values (v_first, v_last, v_phone)
    on conflict (phone) do update set last_name = coalesce(public.customers.last_name, excluded.last_name)
    returning id into cust_id;
  else
    insert into public.customers (first_name, last_name) values (v_first, v_last) returning id into cust_id;
  end if;

  begin
    insert into public.appointments (code, customer_id, employee_id, service_id, starts_at, ends_at, status, price_cents, source, internal_notes)
    values (public.new_booking_code(), cust_id, p_employee_id, p_service_id, p_starts_at,
            p_starts_at + make_interval(mins => sv.duration_min), 'confirmed', sv.price_cents,
            coalesce(p_source, 'manual'), nullif(btrim(coalesce(p_notes, '')), ''))
    returning * into appt;
  exception when exclusion_violation then
    raise exception 'SLOT_UNAVAILABLE';
  end;
  return json_build_object('id', appt.id, 'code', appt.code);
end $$;

create or replace function public.admin_set_status(p_id uuid, p_status public.appointment_status)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  appt public.appointments;
  s public.business_settings;
begin
  if not public.is_staff() then raise exception 'FORBIDDEN'; end if;
  select * into s from public.business_settings where id = 1;
  select * into appt from public.appointments where id = p_id for update;
  if appt.id is null then raise exception 'NOT_FOUND'; end if;
  if appt.status = p_status then return; end if;

  begin
    update public.appointments set status = p_status where id = p_id;
  exception when exclusion_violation then
    raise exception 'SLOT_UNAVAILABLE';
  end;

  if p_status = 'completed' then
    insert into public.payment_records (appointment_id, amount_cents, concept, created_by)
    values (appt.id, appt.price_cents, 'Cita ' || appt.code, (select auth.uid()))
    on conflict (appointment_id) do nothing;
    insert into public.loyalty_accounts (customer_id, stamps, total_visits)
    values (appt.customer_id, s.stamps_per_visit, 1)
    on conflict (customer_id) do update set
      stamps = public.loyalty_accounts.stamps + s.stamps_per_visit,
      total_visits = public.loyalty_accounts.total_visits + 1,
      updated_at = now();
    insert into public.loyalty_transactions (customer_id, appointment_id, stamps_delta, reason)
    values (appt.customer_id, appt.id, s.stamps_per_visit, 'Visita completada');
  elsif appt.status = 'completed' then
    delete from public.payment_records where appointment_id = appt.id;
    update public.loyalty_accounts set
      stamps = greatest(stamps - s.stamps_per_visit, 0),
      total_visits = greatest(total_visits - 1, 0),
      updated_at = now()
    where customer_id = appt.customer_id;
    insert into public.loyalty_transactions (customer_id, appointment_id, stamps_delta, reason)
    values (appt.customer_id, appt.id, -s.stamps_per_visit, 'Visita deshecha');
  end if;

  if p_status = 'cancelled' then
    update public.notifications set status = 'skipped'
    where appointment_id = appt.id and status = 'pending' and kind = 'reminder';
    insert into public.notifications (appointment_id, customer_id, audience, kind)
    values (appt.id, appt.customer_id, 'customer', 'cancelled');
  end if;
end $$;

create or replace function public.admin_reschedule(p_id uuid, p_starts_at timestamptz)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  appt public.appointments;
begin
  if not public.is_staff() then raise exception 'FORBIDDEN'; end if;
  select * into appt from public.appointments where id = p_id for update;
  if appt.id is null then raise exception 'NOT_FOUND'; end if;
  begin
    update public.appointments
    set starts_at = p_starts_at, ends_at = p_starts_at + (appt.ends_at - appt.starts_at)
    where id = p_id;
  exception when exclusion_violation then
    raise exception 'SLOT_UNAVAILABLE';
  end;
  insert into public.notifications (appointment_id, customer_id, audience, kind)
  values (appt.id, appt.customer_id, 'customer', 'rescheduled');
end $$;

create or replace function public.redeem_reward(p_customer_id uuid, p_reward_id uuid)
returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  r public.rewards;
begin
  if not public.is_staff() then raise exception 'FORBIDDEN'; end if;
  select * into r from public.rewards where id = p_reward_id and active;
  if r.id is null then raise exception 'NOT_FOUND'; end if;
  update public.loyalty_accounts set stamps = stamps - r.visits_required, updated_at = now()
  where customer_id = p_customer_id and stamps >= r.visits_required;
  if not found then raise exception 'NOT_ENOUGH_STAMPS'; end if;
  insert into public.loyalty_transactions (customer_id, reward_id, stamps_delta, reason)
  values (p_customer_id, r.id, -r.visits_required, 'Canje: ' || r.name);
end $$;

revoke execute on function public.normalize_phone(text), public.customer_login(text, text), public.get_my_account(uuid),
  public.cancel_my_booking(uuid, text), public.claim_owner(text),
  public.admin_create_appointment(uuid, uuid, timestamptz, text, text, text, text, public.booking_source),
  public.admin_set_status(uuid, public.appointment_status), public.admin_reschedule(uuid, timestamptz),
  public.redeem_reward(uuid, uuid) from public, anon, authenticated;
grant execute on function public.customer_login(text, text), public.get_my_account(uuid), public.cancel_my_booking(uuid, text) to anon, authenticated;
grant execute on function public.claim_owner(text),
  public.admin_create_appointment(uuid, uuid, timestamptz, text, text, text, text, public.booking_source),
  public.admin_set_status(uuid, public.appointment_status), public.admin_reschedule(uuid, timestamptz),
  public.redeem_reward(uuid, uuid) to authenticated;

update public.business_settings set booking_enabled = true where id = 1;
