alter table public.products add column demo_visible boolean not null default false;
alter table public.products add constraint demo_visibility_guard check(not demo_visible or (is_demo and not published and noindex));
create policy demo_catalogue_read on public.products for select to anon,authenticated using(is_demo and demo_visible and not published and noindex);
update public.products set demo_visible=true, specifications=jsonb_build_object('Record type','Demonstration','Category',case when sku in ('DEMO-CAT-008','DEMO-CAT-009') then 'Weighing' when sku in ('DEMO-CAT-005','DEMO-CAT-006','DEMO-CAT-007') then 'Measuring' else 'Storage and general accessories' end) where is_demo and sku like 'DEMO-CAT-%';
