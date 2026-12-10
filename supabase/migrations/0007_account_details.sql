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
