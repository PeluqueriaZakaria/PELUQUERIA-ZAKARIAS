create or replace function public.admin_delete_customer(p_customer_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_staff() then
    raise exception 'FORBIDDEN';
  end if;
  if not exists (select 1 from public.customers where id = p_customer_id) then
    raise exception 'NOT_FOUND';
  end if;
  delete from public.appointments where customer_id = p_customer_id;
  delete from public.customers where id = p_customer_id;
end;
$$;

revoke all on function public.admin_delete_customer(uuid) from public, anon;
grant execute on function public.admin_delete_customer(uuid) to authenticated;
