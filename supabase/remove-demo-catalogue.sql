-- Demo catalogue retired (applied 2026-12-08): sample DEMO-CAT products and their guard removed.
delete from public.products where is_demo = true and sku like 'DEMO-CAT-%' and published = false;
drop policy if exists demo_catalogue_read on public.products;
drop trigger if exists magies_demo_identity_guard on public.products;
drop function if exists public.magies_demo_identity_guard();
