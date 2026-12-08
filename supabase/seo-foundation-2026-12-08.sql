-- SEO foundation (2026-12-08): accurate lastmod dates, product families, automatic redirects on URL changes.

-- 1. Last-modified timestamps for XML sitemaps
alter table public.products   add column if not exists updated_at timestamptz not null default now();
alter table public.categories add column if not exists updated_at timestamptz not null default now();
alter table public.brands     add column if not exists updated_at timestamptz not null default now();
create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path='' as $$
begin new.updated_at := now(); return new; end $$;
create or replace function public.touch_modified_at() returns trigger language plpgsql set search_path='' as $$
begin new.modified_at := now(); return new; end $$;
drop trigger if exists products_touch on public.products;     create trigger products_touch   before update on public.products   for each row execute function public.touch_updated_at();
drop trigger if exists categories_touch on public.categories; create trigger categories_touch before update on public.categories for each row execute function public.touch_updated_at();
drop trigger if exists brands_touch on public.brands;         create trigger brands_touch     before update on public.brands     for each row execute function public.touch_updated_at();
drop trigger if exists pages_touch on public.pages;           create trigger pages_touch      before update on public.pages      for each row execute function public.touch_modified_at();

-- 2. Linked product families (distinct models of one product line, each with its own URL)
alter table public.products add column if not exists product_family text;
alter table public.products add column if not exists variant_label text;
alter table public.products drop constraint if exists products_family_len;
alter table public.products add constraint products_family_len check ((product_family is null or char_length(product_family) between 2 and 80) and (variant_label is null or char_length(variant_label) between 1 and 40));
create index if not exists products_family_idx on public.products (lower(product_family)) where product_family is not null;

-- 3. Automatic 301 redirects when a public URL changes
create or replace function public.add_seo_redirect(old_path text, new_path text) returns void language plpgsql security definer set search_path='' as $$
begin
  if old_path is null or new_path is null or old_path = new_path then return; end if;
  delete from public.seo_redirects where source_path = new_path;               -- the new URL is live again
  update public.seo_redirects set destination_path = new_path where destination_path = old_path; -- no chains
  insert into public.seo_redirects (source_path, destination_path, enabled)
  select old_path, new_path, true where not exists (select 1 from public.seo_redirects where source_path = old_path);
  update public.seo_redirects set destination_path = new_path, enabled = true where source_path = old_path;
end $$;
revoke all on function public.add_seo_redirect(text,text) from public, anon, authenticated;

create or replace function public.redirect_on_slug_change() returns trigger language plpgsql security definer set search_path='' as $$
declare prefix text;
begin
  if new.slug is not distinct from old.slug then return new; end if;
  prefix := case tg_table_name when 'products' then '/product/' when 'categories' then '/product-category/' when 'brands' then '/brands/' end;
  if tg_table_name = 'pages' then
    prefix := case when new.content_type in ('blog','article') then '/blog/' else '/' end;
  end if;
  perform public.add_seo_redirect(prefix || old.slug || '/', prefix || new.slug || '/');
  return new;
end $$;
drop trigger if exists products_slug_redirect on public.products;     create trigger products_slug_redirect   after update of slug on public.products   for each row execute function public.redirect_on_slug_change();
drop trigger if exists categories_slug_redirect on public.categories; create trigger categories_slug_redirect after update of slug on public.categories for each row execute function public.redirect_on_slug_change();
drop trigger if exists brands_slug_redirect on public.brands;         create trigger brands_slug_redirect     after update of slug on public.brands     for each row execute function public.redirect_on_slug_change();
drop trigger if exists pages_slug_redirect on public.pages;           create trigger pages_slug_redirect      after update of slug on public.pages      for each row execute function public.redirect_on_slug_change();

-- The storefront reads enabled redirects (paths only) to answer old URLs with 301.
drop policy if exists public_redirects on public.seo_redirects;
create policy public_redirects on public.seo_redirects for select to anon, authenticated using (enabled);
