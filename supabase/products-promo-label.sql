-- Staff-controlled sales label shown on product cards and product pages.
alter table public.products add column if not exists promo_label text;
alter table public.products drop constraint if exists products_promo_label_len;
alter table public.products add constraint products_promo_label_len check (promo_label is null or char_length(promo_label) between 1 and 24);
