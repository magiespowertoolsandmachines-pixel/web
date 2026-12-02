
-- Keep demonstration data distinct from real catalogue records.
alter table public.products add column is_demo boolean not null default false;
update public.products set is_demo=true where sku like 'DEMO-CAT-%';
alter table public.products add constraint catalogue_demo_private check(not is_demo or (not published and noindex and not featured and not verified_best_seller));
create function public.magies_demo_identity_guard() returns trigger language plpgsql security invoker set search_path='' as $f$
begin
 if old.is_demo and (not new.is_demo or new.sku<>old.sku) then raise exception 'Demo record identity is immutable; create a separate verified product'; end if;
 return new;
end $f$;
revoke execute on function public.magies_demo_identity_guard() from public,anon,authenticated;
create trigger magies_demo_identity_guard before update on public.products for each row execute function public.magies_demo_identity_guard();
-- Review public copy contains no private verification note or customer identifier.
alter table public.catalogue_review_queue add column consent_confirmed boolean not null default false;
alter table public.catalogue_review_queue add constraint approved_review_requires_verification check(status<>'approved' or (consent_confirmed and length(trim(source_note))>0));
create table public.catalogue_public_reviews (
 id uuid primary key references public.catalogue_review_queue(id) on delete cascade,
 product_id uuid not null references public.products(id) on delete cascade,
 rating smallint not null check(rating between 1 and 5),
 review_text text not null check(length(trim(review_text)) between 1 and 4000),
 created_at timestamptz not null default now()
);
alter table public.catalogue_public_reviews enable row level security;
revoke all on public.catalogue_public_reviews from public,anon,authenticated;
grant select on public.catalogue_public_reviews to anon;
grant select,insert,update,delete on public.catalogue_public_reviews to authenticated;
create policy staff_manage on public.catalogue_public_reviews for all to authenticated using(exists(select 1 from public.staff_members s where s.user_id=(select auth.uid()))) with check(exists(select 1 from public.staff_members s where s.user_id=(select auth.uid())));
create policy public_reviews_read on public.catalogue_public_reviews for select to anon,authenticated using(exists(select 1 from public.products p where p.id=product_id and p.published and not p.is_demo));
create index catalogue_public_reviews_product_idx on public.catalogue_public_reviews(product_id);
create function public.magies_sync_review_public_copy() returns trigger language plpgsql security invoker set search_path='' as $f$
begin
 if new.status='approved' and new.consent_confirmed and length(trim(new.source_note))>0 then
  insert into public.catalogue_public_reviews(id,product_id,rating,review_text,created_at) values(new.id,new.product_id,new.rating,new.review_text,new.created_at)
  on conflict(id) do update set product_id=excluded.product_id,rating=excluded.rating,review_text=excluded.review_text;
 else
  delete from public.catalogue_public_reviews where id=new.id;
 end if;
 return new;
end $f$;
revoke execute on function public.magies_sync_review_public_copy() from public,anon,authenticated;
create trigger magies_sync_review_public_copy after insert or update on public.catalogue_review_queue for each row execute function public.magies_sync_review_public_copy();
