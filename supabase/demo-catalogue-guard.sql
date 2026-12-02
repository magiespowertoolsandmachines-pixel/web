alter table public.products add constraint demo_catalogue_stays_private check (sku not like 'DEMO-CAT-%' or (published=false and noindex=true and featured=false and verified_best_seller=false));
