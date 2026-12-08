-- Automatic, editable SEO defaults (2026-12-08): slug, internal product ID (SKU) and image alt text
-- are filled in when staff leave them blank. Staff values always win.
create or replace function public.slugify(t text) returns text language sql immutable set search_path='' as $$
  select trim(both '-' from regexp_replace(lower(coalesce(t,'')), '[^a-z0-9]+', '-', 'g'))
$$;

create or replace function public.product_seo_defaults() returns trigger language plpgsql set search_path='' as $$
declare base text; candidate text; n int := 1;
begin
  if coalesce(trim(new.slug),'') = '' then
    base := left(public.slugify(new.name), 90); candidate := base;
    while exists (select 1 from public.products p where p.slug = candidate and p.id is distinct from new.id) loop
      n := n + 1; candidate := base || '-' || n;
    end loop;
    new.slug := candidate;
  end if;
  if coalesce(trim(new.sku),'') = '' then
    base := 'MAG-' || upper(left(new.slug, 40)); candidate := base; n := 1;
    while exists (select 1 from public.products p where p.sku = candidate and p.id is distinct from new.id) loop
      n := n + 1; candidate := base || '-' || n;
    end loop;
    new.sku := candidate;
  end if;
  if coalesce(trim(new.image_alt),'') = '' and coalesce(trim(new.image_url),'') <> '' then
    new.image_alt := trim(new.name);
  end if;
  return new;
end $$;
drop trigger if exists products_seo_defaults on public.products;
create trigger products_seo_defaults before insert or update on public.products for each row execute function public.product_seo_defaults();

create or replace function public.taxonomy_slug_default() returns trigger language plpgsql set search_path='' as $$
begin
  if coalesce(trim(new.slug),'') = '' then new.slug := public.slugify(new.name); end if;
  return new;
end $$;
drop trigger if exists categories_slug_default on public.categories;
create trigger categories_slug_default before insert or update on public.categories for each row execute function public.taxonomy_slug_default();
drop trigger if exists brands_slug_default on public.brands;
create trigger brands_slug_default before insert or update on public.brands for each row execute function public.taxonomy_slug_default();

-- Internal product IDs are unique.
create unique index if not exists products_sku_unique on public.products (sku) where sku is not null and sku <> '';
-- New records are indexable unless staff tick Noindex.
alter table public.products   alter column noindex set default false;
alter table public.categories alter column noindex set default false;
alter table public.brands     alter column noindex set default false;
alter table public.pages      alter column noindex set default false;
update public.products set image_alt = trim(name) where coalesce(trim(image_alt),'') = '' and coalesce(trim(image_url),'') <> '';
