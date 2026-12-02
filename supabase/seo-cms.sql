
alter table public.pages add column if not exists content_type text not null default 'page', add column if not exists meta_title text not null default '', add column if not exists meta_description text not null default '', add column if not exists noindex boolean not null default true, add column if not exists canonical_url text not null default '', add column if not exists og_image text not null default '', add column if not exists author_name text not null default '', add column if not exists modified_at timestamptz not null default now(), add column if not exists published_at timestamptz;
alter table public.products add column if not exists short_description text not null default '', add column if not exists sale_price numeric(14,2) check(sale_price>=0 and sale_price<=price), add column if not exists model_number text not null default '', add column if not exists mpn text not null default '', add column if not exists gtin text not null default '', add column if not exists image_alt text not null default '', add column if not exists features text not null default '', add column if not exists benefits text not null default '', add column if not exists specifications jsonb not null default '{}'::jsonb, add column if not exists applications text not null default '', add column if not exists gallery jsonb not null default '[]'::jsonb, add column if not exists video_url text not null default '', add column if not exists manual_url text not null default '', add column if not exists datasheet_url text not null default '', add column if not exists warranty_text text not null default '', add column if not exists delivery_text text not null default '', add column if not exists faqs jsonb not null default '[]'::jsonb;
alter table public.brands add column if not exists slug text, add column if not exists description text not null default '', add column if not exists image_url text not null default '';
create unique index if not exists brands_slug_unique on public.brands(slug) where slug is not null;
alter table public.products add column if not exists meta_title text not null default '', add column if not exists meta_description text not null default '', add column if not exists noindex boolean not null default true, add column if not exists canonical_url text not null default '', add column if not exists og_image text not null default '';
alter table public.categories add column if not exists meta_title text not null default '', add column if not exists meta_description text not null default '', add column if not exists noindex boolean not null default true, add column if not exists canonical_url text not null default '', add column if not exists og_image text not null default '';
alter table public.brands add column if not exists meta_title text not null default '', add column if not exists meta_description text not null default '', add column if not exists noindex boolean not null default true, add column if not exists canonical_url text not null default '', add column if not exists og_image text not null default '';
create table public.seo_redirects(id uuid primary key default gen_random_uuid(),source_path text not null unique check(source_path ~ '^/[^/]' and source_path !~ '[[:space:]]'),destination_path text not null check(destination_path ~ '^/[^/]' and destination_path !~ '[[:space:]]'),enabled boolean not null default false,created_at timestamptz not null default now(),check(source_path<>destination_path));
create table public.topical_map(id uuid primary key default gen_random_uuid(),topic text not null,cluster text not null default '',intent text not null default '',target_path text not null default '',status text not null default 'planned',notes text not null default '',created_at timestamptz not null default now());
create table public.product_relationships(id uuid primary key default gen_random_uuid(),product_id uuid not null references public.products(id) on delete cascade,related_product_id uuid not null references public.products(id) on delete cascade,relation_type text not null check(relation_type in ('accessory','spare_part','related','alternative')),created_at timestamptz not null default now(),unique(product_id,related_product_id,relation_type),check(product_id<>related_product_id));
create index product_rel_related_idx on public.product_relationships(related_product_id);
create table public.product_variations(id uuid primary key default gen_random_uuid(),product_id uuid not null references public.products(id) on delete cascade,sku text not null unique,attributes jsonb not null default '{}'::jsonb,price numeric(14,2) not null check(price>=0),stock integer not null default 0 check(stock>=0),published boolean not null default false,created_at timestamptz not null default now());
create index product_variations_product_idx on public.product_variations(product_id);
do $body$ declare t text; begin foreach t in array array['seo_redirects','topical_map','product_relationships','product_variations'] loop
execute format('alter table public.%I enable row level security',t);
execute format('revoke all on public.%I from anon,authenticated',t);
execute format('grant select,insert,update,delete on public.%I to authenticated',t);
execute format('create policy staff_manage on public.%I for all to authenticated using (exists(select 1 from public.staff_members s where s.user_id=(select auth.uid()))) with check (exists(select 1 from public.staff_members s where s.user_id=(select auth.uid())))',t);
end loop;end $body$;
grant select on public.product_relationships,public.product_variations to anon;
create policy visible_relationships on public.product_relationships for select to anon,authenticated using(exists(select 1 from public.products p where p.id=product_id and p.published) and exists(select 1 from public.products p where p.id=related_product_id and p.published));
create policy visible_variations on public.product_variations for select to anon,authenticated using(published and exists(select 1 from public.products p where p.id=product_id and p.published));
insert into public.pages(slug,title,content_type,published,noindex) values
('about','About Us','page',false,true),
('contact','Contact Us','page',false,true),
('store-locations','Store Locations','page',false,true),
('faqs','Frequently Asked Questions','page',false,true),
('request-quotation','Request a Quotation','page',false,true),
('delivery-payments','Delivery and Payment Policy','policy',false,true),
('returns-refunds','Returns and Refund Policy','policy',false,true),
('warranty-policy','Warranty Policy','policy',false,true),
('returns-warranty','Returns & Warranty','policy',false,true),
('privacy-policy','Privacy Policy','policy',false,true),
('terms-and-conditions','Terms and Conditions','policy',false,true),
('blog','Blog','hub',false,true),
('buying-guides','Buying Guides','hub',false,true),
('comparisons','Product Comparisons','hub',false,true),
('price-guides','Product Price Guides','hub',false,true),
('knowledge-centre','Knowledge Centre','hub',false,true),
('glossary','Industry Glossary','hub',false,true),
('manuals-datasheets','Manuals and Datasheets','hub',false,true),
('product-applications','Product Applications','hub',false,true),
('accessories','Product Accessories','hub',false,true),
('spare-parts','Spare Parts','hub',false,true),
('product-attributes','Product Attributes','hub',false,true),
('best-sellers','Best-selling Products','hub',false,true),
('industries','Industries and Applications','hub',false,true),
('construction-equipment','Construction Equipment','industry',false,true),
('agricultural-equipment','Agricultural Equipment','industry',false,true),
('industrial-machinery','Industrial Machinery','industry',false,true),
('automotive-workshop-equipment','Automotive Workshop Equipment','industry',false,true),
('landscaping-equipment','Landscaping Equipment','industry',false,true),
('solar-equipment','Solar Equipment','industry',false,true),
('water-supply-equipment','Water Supply Equipment','industry',false,true),
('irrigation-equipment','Irrigation Equipment','industry',false,true),
('electrical-equipment','Electrical Equipment','industry',false,true),
('professional-workshop-equipment','Professional Workshop Equipment','industry',false,true),
('product-comparison','Product Comparison Tool','resource',false,true),
('generator-sizing-calculator','Generator Sizing Calculator','resource',false,true),
('water-pump-sizing-calculator','Water Pump Sizing Calculator','resource',false,true),
('electricity-consumption-calculator','Electricity Consumption Calculator','resource',false,true),
('equipment-selection-tool','Equipment Selection Tool','resource',false,true),
('editorial-guidelines','Editorial Guidelines','page',false,true)
on conflict(slug) do nothing;
