alter table public.employees enable row level security;
alter table public.profiles enable row level security;
alter table public.services enable row level security;
alter table public.employee_services enable row level security;
alter table public.customers enable row level security;
alter table public.appointments enable row level security;
alter table public.business_hours enable row level security;
alter table public.employee_schedules enable row level security;
alter table public.blocked_dates enable row level security;
alter table public.customer_notes enable row level security;
alter table public.rewards enable row level security;
alter table public.loyalty_accounts enable row level security;
alter table public.loyalty_transactions enable row level security;
alter table public.notifications enable row level security;
alter table public.payment_records enable row level security;
alter table public.business_settings enable row level security;

-- Catálogo público: solo lectura de lo activo
create policy services_public_read on public.services for select to anon using (active);
create policy employees_public_read on public.employees for select to anon using (active);
create policy employee_services_public_read on public.employee_services for select to anon using (true);
create policy business_hours_public_read on public.business_hours for select to anon using (true);

-- Personal: lectura de todo
create policy services_staff_read on public.services for select to authenticated using ((select public.is_staff()));
create policy employees_staff_read on public.employees for select to authenticated using ((select public.is_staff()));
create policy employee_services_staff_read on public.employee_services for select to authenticated using ((select public.is_staff()));
create policy business_hours_staff_read on public.business_hours for select to authenticated using ((select public.is_staff()));
create policy employee_schedules_staff_read on public.employee_schedules for select to authenticated using ((select public.is_staff()));
create policy blocked_dates_staff_read on public.blocked_dates for select to authenticated using ((select public.is_staff()));
create policy settings_staff_read on public.business_settings for select to authenticated using ((select public.is_staff()));
create policy rewards_staff_read on public.rewards for select to authenticated using ((select public.is_staff()));
create policy profiles_read on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_owner()));

-- Configuración del negocio: solo el propietario escribe
create policy services_owner_ins on public.services for insert to authenticated with check ((select public.is_owner()));
create policy services_owner_upd on public.services for update to authenticated using ((select public.is_owner())) with check ((select public.is_owner()));
create policy services_owner_del on public.services for delete to authenticated using ((select public.is_owner()));
create policy employees_owner_ins on public.employees for insert to authenticated with check ((select public.is_owner()));
create policy employees_owner_upd on public.employees for update to authenticated using ((select public.is_owner())) with check ((select public.is_owner()));
create policy employees_owner_del on public.employees for delete to authenticated using ((select public.is_owner()));
create policy employee_services_owner_ins on public.employee_services for insert to authenticated with check ((select public.is_owner()));
create policy employee_services_owner_del on public.employee_services for delete to authenticated using ((select public.is_owner()));
create policy business_hours_owner_ins on public.business_hours for insert to authenticated with check ((select public.is_owner()));
create policy business_hours_owner_upd on public.business_hours for update to authenticated using ((select public.is_owner())) with check ((select public.is_owner()));
create policy business_hours_owner_del on public.business_hours for delete to authenticated using ((select public.is_owner()));
create policy employee_schedules_owner_ins on public.employee_schedules for insert to authenticated with check ((select public.is_owner()));
create policy employee_schedules_owner_upd on public.employee_schedules for update to authenticated using ((select public.is_owner())) with check ((select public.is_owner()));
create policy employee_schedules_owner_del on public.employee_schedules for delete to authenticated using ((select public.is_owner()));
create policy blocked_dates_owner_ins on public.blocked_dates for insert to authenticated with check ((select public.is_owner()));
create policy blocked_dates_owner_upd on public.blocked_dates for update to authenticated using ((select public.is_owner())) with check ((select public.is_owner()));
create policy blocked_dates_owner_del on public.blocked_dates for delete to authenticated using ((select public.is_owner()));
create policy settings_owner_upd on public.business_settings for update to authenticated using ((select public.is_owner())) with check ((select public.is_owner()));
create policy rewards_owner_ins on public.rewards for insert to authenticated with check ((select public.is_owner()));
create policy rewards_owner_upd on public.rewards for update to authenticated using ((select public.is_owner())) with check ((select public.is_owner()));
create policy rewards_owner_del on public.rewards for delete to authenticated using ((select public.is_owner()));

-- Operativa diaria: todo el personal
create policy customers_staff_all on public.customers for all to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
create policy appointments_staff_all on public.appointments for all to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
create policy customer_notes_staff_all on public.customer_notes for all to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
create policy loyalty_accounts_staff_all on public.loyalty_accounts for all to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
create policy loyalty_tx_staff_all on public.loyalty_transactions for all to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
create policy notifications_staff_read on public.notifications for select to authenticated using ((select public.is_staff()));
create policy payments_staff_all on public.payment_records for all to authenticated using ((select public.is_staff())) with check ((select public.is_staff()));
