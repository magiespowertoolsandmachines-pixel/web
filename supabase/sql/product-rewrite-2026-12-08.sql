-- 2026-12-08: catalogue rewrite of all 435 published products (engine: supabase/functions/product-rewrite/engine.js).
-- Old content is kept in products_content_backup (run = '2026-12-08-product-rewrite').

-- ROLLBACK (restores every rewritten field from the backup):
-- update products p set name=b.name, meta_title=b.meta_title, meta_description=b.meta_description,
--   short_description=b.short_description, description=b.description, specifications=b.specifications,
--   image_alt=b.image_alt, model_number=b.model_number
-- from products_content_backup b where b.product_id=p.id and b.run='2026-12-08-product-rewrite';

-- Keeps the KSh price inside meta_description in step when price or sale_price changes.
create or replace function public.sync_meta_price() returns trigger language plpgsql set search_path=public as $$
declare v numeric := case when coalesce(new.sale_price,0)>0 and new.sale_price<new.price then new.sale_price else new.price end;
begin
  if v > 0 and new.meta_description ~ 'KSh [0-9,]+' and (new.price is distinct from old.price or new.sale_price is distinct from old.sale_price) then
    new.meta_description := regexp_replace(new.meta_description, 'KSh [0-9,]+', 'KSh ' || to_char(round(v), 'FM999,999,999'));
  end if;
  return new;
end $$;
drop trigger if exists products_sync_meta_price on public.products;
create trigger products_sync_meta_price before update of price, sale_price on public.products for each row execute function public.sync_meta_price();
