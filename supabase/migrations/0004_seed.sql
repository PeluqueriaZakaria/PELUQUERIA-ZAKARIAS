insert into public.business_settings (id) values (1) on conflict (id) do nothing;

insert into public.employees (name, sort_order) values ('Zakarias', 1);

-- Duraciones provisionales (30 min): el propietario debe ajustarlas antes de activar las reservas.
insert into public.services (slug, name, description, price_cents, duration_min, image_url, sort_order) values
  ('corte', 'Corte', 'Corte de pelo a máquina y tijera.', 1000, 30, '/media/servicios/corte.jpg', 1),
  ('corte-barba', 'Corte + Barba', 'Corte de pelo y arreglo de barba.', 1500, 30, '/media/servicios/corte-barba.jpg', 2),
  ('corte-diseno', 'Corte con diseño', 'Corte con líneas o dibujo a navaja.', 1200, 30, '/media/servicios/corte-diseno.jpg', 3),
  ('jubilados', 'Jubilados', 'Corte con precio especial para jubilados.', 600, 30, '/media/servicios/jubilados.jpg', 4),
  ('fade-ninos', 'Corte fade niños', 'Corte degradado para niños.', 800, 30, '/media/servicios/fade-ninos.jpg', 5),
  ('tijera', 'Corte a tijera', 'Corte trabajado íntegramente a tijera.', 1300, 30, '/media/servicios/tijera.jpg', 6);

insert into public.employee_services (employee_id, service_id)
select e.id, s.id from public.employees e cross join public.services s;

insert into public.business_hours (weekday, opens, closes)
select d, '10:00'::time, '14:30'::time from generate_series(1, 7) d
union all
select d, '16:00'::time, '21:00'::time from generate_series(1, 6) d;
