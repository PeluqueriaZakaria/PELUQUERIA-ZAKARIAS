alter table public.business_settings add column if not exists max_no_shows int not null default 2 check (max_no_shows >= 0);
alter table public.customers add column if not exists no_show_reset_at timestamptz;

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

  if s.max_no_shows > 0 and (
      select count(*) from public.appointments a
      where a.customer_id = cust_id and a.status = 'no_show'
        and a.starts_at > coalesce((select cu.no_show_reset_at from public.customers cu where cu.id = cust_id), '-infinity'::timestamptz)
    ) >= s.max_no_shows then
    raise exception 'BLOCKED_NO_SHOWS';
  end if;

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

create or replace function public.get_my_account(p_token uuid)
returns json language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'first_name', c.first_name,
    'last_name', c.last_name,
    'phone', c.phone,
    'member_since', c.created_at,
    'stamps', coalesce((select la.stamps from public.loyalty_accounts la where la.customer_id = c.id), 0),
    'total_visits', coalesce((select la.total_visits from public.loyalty_accounts la where la.customer_id = c.id), 0),
    'stamps_per_visit', s.stamps_per_visit,
    'rewards', coalesce((select json_agg(json_build_object('name', r.name, 'description', r.description, 'visits_required', r.visits_required) order by r.visits_required)
                         from public.rewards r where r.active), '[]'::json),
    'appointments', coalesce((
      select json_agg(json_build_object(
        'code', a.code, 'status', a.status, 'starts_at', a.starts_at, 'price_cents', a.price_cents,
        'service', sv.name, 'employee', e.name, 'service_id', a.service_id, 'employee_id', a.employee_id,
        'can_cancel', a.status in ('pending', 'confirmed') and a.starts_at - make_interval(hours => s.cancel_limit_hours) > now()
      ) order by a.starts_at desc)
      from public.appointments a
      join public.services sv on sv.id = a.service_id
      join public.employees e on e.id = a.employee_id
      where a.customer_id = c.id), '[]'::json),
    'blocked', s.max_no_shows > 0 and (select count(*) from public.appointments a where a.customer_id = c.id and a.status = 'no_show' and a.starts_at > coalesce(c.no_show_reset_at, '-infinity'::timestamptz)) >= s.max_no_shows,
    'cancel_limit_hours', s.cancel_limit_hours)
  from public.customers c cross join public.business_settings s
  where c.access_token = p_token;
$$;

create or replace function public.reschedule_my_booking(p_token uuid, p_code text, p_starts_at timestamptz)
returns json language plpgsql volatile security definer set search_path = '' as $$
declare
  appt public.appointments;
  s public.business_settings;
  d int;
begin
  select * into s from public.business_settings where id = 1;
  select a.* into appt from public.appointments a
  join public.customers c on c.id = a.customer_id
  where c.access_token = p_token and a.code = upper(p_code)
  for update of a;
  if appt.id is null then raise exception 'NOT_FOUND'; end if;
  if appt.status not in ('pending', 'confirmed') then raise exception 'NOT_CANCELLABLE'; end if;
  if appt.starts_at - make_interval(hours => s.cancel_limit_hours) <= now() then raise exception 'TOO_LATE'; end if;
  if p_starts_at = appt.starts_at then
    return json_build_object('code', appt.code, 'starts_at', appt.starts_at);
  end if;

  update public.appointments set status = 'cancelled' where id = appt.id;
  if not exists (
    select 1 from public.get_available_slots(appt.service_id, appt.employee_id, (p_starts_at at time zone s.timezone)::date) g
    where g.slot = p_starts_at
  ) then raise exception 'SLOT_UNAVAILABLE'; end if;

  select sv.duration_min into d from public.services sv where sv.id = appt.service_id;
  begin
    update public.appointments
    set starts_at = p_starts_at, ends_at = p_starts_at + make_interval(mins => d), status = appt.status
    where id = appt.id;
  exception when exclusion_violation then
    raise exception 'SLOT_UNAVAILABLE';
  end;

  update public.notifications
  set scheduled_for = p_starts_at - make_interval(hours => s.reminder_hours_before)
  where appointment_id = appt.id and kind = 'reminder' and status = 'pending';
  insert into public.notifications (appointment_id, customer_id, audience, kind)
  values (appt.id, appt.customer_id, 'customer', 'rescheduled'),
         (appt.id, appt.customer_id, 'owner', 'modified');
  return json_build_object('code', appt.code, 'starts_at', p_starts_at);
end $$;

revoke execute on function public.reschedule_my_booking(uuid, text, timestamptz) from public, anon, authenticated;
grant execute on function public.reschedule_my_booking(uuid, text, timestamptz) to anon, authenticated;
