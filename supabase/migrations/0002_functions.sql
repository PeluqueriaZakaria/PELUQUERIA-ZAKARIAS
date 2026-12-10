create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = (select auth.uid()));
$$;

create or replace function public.is_owner()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles p where p.id = (select auth.uid()) and p.role = 'owner');
$$;

create or replace function public.get_public_config()
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'booking_enabled', s.booking_enabled,
    'max_advance_days', s.max_advance_days,
    'cancel_limit_hours', s.cancel_limit_hours,
    'timezone', s.timezone)
  from public.business_settings s where s.id = 1;
$$;

create or replace function public.get_available_slots(p_service_id uuid, p_employee_id uuid, p_day date)
returns table (slot timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare
  s public.business_settings;
  d int;
  dow int;
  today date;
begin
  select * into s from public.business_settings where id = 1;
  if s.id is null or not s.booking_enabled then return; end if;

  select sv.duration_min into d from public.services sv where sv.id = p_service_id and sv.active;
  if d is null then return; end if;

  if not exists (
    select 1 from public.employees e
    join public.employee_services es on es.employee_id = e.id
    where e.id = p_employee_id and e.active and es.service_id = p_service_id
  ) then return; end if;

  today := (now() at time zone s.timezone)::date;
  if p_day < today or p_day > today + s.max_advance_days then return; end if;

  if exists (
    select 1 from public.blocked_dates b
    where p_day between b.starts_on and b.ends_on
      and (b.employee_id is null or b.employee_id = p_employee_id)
  ) then return; end if;

  dow := extract(isodow from p_day)::int;

  return query
  with ranges as (
    select es.opens, es.closes from public.employee_schedules es
    where es.employee_id = p_employee_id and es.weekday = dow
    union all
    select bh.opens, bh.closes from public.business_hours bh
    where bh.weekday = dow
      and not exists (select 1 from public.employee_schedules x where x.employee_id = p_employee_id)
  ),
  cand as (
    select ((p_day + r.opens) at time zone s.timezone) + make_interval(mins => n * s.slot_interval_min) as st,
           ((p_day + r.closes) at time zone s.timezone) as cl
    from ranges r
    cross join generate_series(0, 287) as n
  )
  select c.st from cand c
  where c.st + make_interval(mins => d) <= c.cl
    and c.st >= now() + make_interval(mins => s.min_notice_min)
    and not exists (
      select 1 from public.appointments a
      where a.employee_id = p_employee_id
        and a.status in ('pending', 'confirmed', 'completed')
        and tstzrange(a.starts_at, a.ends_at, '[)') && tstzrange(c.st, c.st + make_interval(mins => d), '[)')
    )
  order by 1;
end $$;

create or replace function public.new_booking_code()
returns text language plpgsql volatile set search_path = '' as $$
declare c text;
begin
  loop
    c := 'ZK-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));
    exit when not exists (select 1 from public.appointments a where a.code = c);
  end loop;
  return c;
end $$;

create or replace function public.create_booking(
  p_service_id uuid,
  p_employee_id uuid,
  p_starts_at timestamptz,
  p_first_name text,
  p_last_name text,
  p_phone text,
  p_email text,
  p_notes text,
  p_privacy boolean,
  p_marketing boolean
) returns json
language plpgsql volatile security definer set search_path = '' as $$
declare
  s public.business_settings;
  sv public.services;
  cust_id uuid;
  appt public.appointments;
  v_first text := btrim(coalesce(p_first_name, ''));
  v_last text := nullif(btrim(coalesce(p_last_name, '')), '');
  v_phone text := regexp_replace(coalesce(p_phone, ''), '[\s\-\.()]', '', 'g');
  v_email text := nullif(lower(btrim(coalesce(p_email, ''))), '');
  v_notes text := nullif(btrim(coalesce(p_notes, '')), '');
  v_day date;
begin
  if p_privacy is not true then raise exception 'PRIVACY_REQUIRED'; end if;
  if char_length(v_first) < 1 or char_length(v_first) > 60 then raise exception 'INVALID_NAME'; end if;
  if v_phone !~ '^\+[0-9]{8,15}$' then raise exception 'INVALID_PHONE'; end if;
  if v_email is not null and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'INVALID_EMAIL'; end if;
  if v_notes is not null and char_length(v_notes) > 500 then raise exception 'INVALID_NOTES'; end if;

  select * into s from public.business_settings where id = 1;
  select * into sv from public.services where id = p_service_id and active;
  if sv.id is null then raise exception 'SERVICE_UNAVAILABLE'; end if;

  v_day := (p_starts_at at time zone s.timezone)::date;
  if not exists (
    select 1 from public.get_available_slots(p_service_id, p_employee_id, v_day) g where g.slot = p_starts_at
  ) then raise exception 'SLOT_UNAVAILABLE'; end if;

  insert into public.customers (first_name, last_name, phone, email, privacy_accepted_at, marketing_consent)
  values (v_first, v_last, v_phone, v_email, now(), coalesce(p_marketing, false))
  on conflict (phone) do update set
    email = coalesce(public.customers.email, excluded.email),
    last_name = coalesce(public.customers.last_name, excluded.last_name),
    privacy_accepted_at = coalesce(public.customers.privacy_accepted_at, now()),
    marketing_consent = public.customers.marketing_consent or excluded.marketing_consent
  returning id into cust_id;

  if (select count(*) from public.appointments a
      where a.customer_id = cust_id and a.status in ('pending', 'confirmed') and a.starts_at > now())
     >= s.max_active_bookings_per_phone then
    raise exception 'TOO_MANY_BOOKINGS';
  end if;

  begin
    insert into public.appointments (code, customer_id, employee_id, service_id, starts_at, ends_at, status, price_cents, source, customer_notes)
    values (public.new_booking_code(), cust_id, p_employee_id, p_service_id, p_starts_at,
            p_starts_at + make_interval(mins => sv.duration_min),
            case when s.auto_confirm then 'confirmed'::public.appointment_status else 'pending'::public.appointment_status end,
            sv.price_cents, 'online', v_notes)
    returning * into appt;
  exception when exclusion_violation then
    raise exception 'SLOT_UNAVAILABLE';
  end;

  insert into public.notifications (appointment_id, customer_id, audience, kind)
  values (appt.id, cust_id, 'customer', 'booking_confirmed'),
         (appt.id, cust_id, 'owner', 'new_booking');
  if s.reminder_hours_before > 0 and appt.starts_at - make_interval(hours => s.reminder_hours_before) > now() then
    insert into public.notifications (appointment_id, customer_id, audience, kind, scheduled_for)
    values (appt.id, cust_id, 'customer', 'reminder', appt.starts_at - make_interval(hours => s.reminder_hours_before));
  end if;

  return json_build_object('code', appt.code, 'token', appt.manage_token);
end $$;

create or replace function public.get_booking(p_code text, p_token uuid)
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'code', a.code,
    'status', a.status,
    'starts_at', a.starts_at,
    'ends_at', a.ends_at,
    'price_cents', a.price_cents,
    'service', sv.name,
    'employee', e.name,
    'first_name', c.first_name,
    'can_cancel', a.status in ('pending', 'confirmed')
      and a.starts_at - make_interval(hours => s.cancel_limit_hours) > now(),
    'cancel_limit_hours', s.cancel_limit_hours)
  from public.appointments a
  join public.services sv on sv.id = a.service_id
  join public.employees e on e.id = a.employee_id
  join public.customers c on c.id = a.customer_id
  cross join public.business_settings s
  where a.code = upper(p_code) and a.manage_token = p_token;
$$;

create or replace function public.cancel_booking(p_code text, p_token uuid)
returns json language plpgsql volatile security definer set search_path = '' as $$
declare
  appt public.appointments;
  s public.business_settings;
begin
  select * into s from public.business_settings where id = 1;
  select * into appt from public.appointments a
  where a.code = upper(p_code) and a.manage_token = p_token for update;
  if appt.id is null then raise exception 'NOT_FOUND'; end if;
  if appt.status not in ('pending', 'confirmed') then raise exception 'NOT_CANCELLABLE'; end if;
  if appt.starts_at - make_interval(hours => s.cancel_limit_hours) <= now() then raise exception 'TOO_LATE'; end if;

  update public.appointments set status = 'cancelled' where id = appt.id;
  update public.notifications set status = 'skipped'
  where appointment_id = appt.id and status = 'pending' and kind = 'reminder';
  insert into public.notifications (appointment_id, customer_id, audience, kind)
  values (appt.id, appt.customer_id, 'customer', 'cancelled'),
         (appt.id, appt.customer_id, 'owner', 'cancelled');
  return json_build_object('code', appt.code, 'status', 'cancelled');
end $$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.is_staff(), public.is_owner() to authenticated;
grant execute on function public.get_public_config() to anon, authenticated;
grant execute on function public.get_available_slots(uuid, uuid, date) to anon, authenticated;
grant execute on function public.create_booking(uuid, uuid, timestamptz, text, text, text, text, text, boolean, boolean) to anon, authenticated;
grant execute on function public.get_booking(text, uuid) to anon, authenticated;
grant execute on function public.cancel_booking(text, uuid) to anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
