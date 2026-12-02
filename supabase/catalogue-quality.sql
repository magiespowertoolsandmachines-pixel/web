
create table public.catalogue_review_queue (
 id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade,
 rating smallint not null check(rating between 1 and 5), review_text text not null check(length(trim(review_text)) between 1 and 4000),
 source_note text not null default '', status text not null default 'pending' check(status in ('pending','approved','rejected')),
 created_at timestamptz not null default now()
);
create index catalogue_review_product_idx on public.catalogue_review_queue(product_id);
alter table public.catalogue_review_queue enable row level security;
revoke all on public.catalogue_review_queue from public,anon,authenticated;
grant select,insert,update,delete on public.catalogue_review_queue to authenticated;
create policy staff_manage on public.catalogue_review_queue for all to authenticated using(exists(select 1 from public.staff_members s where s.user_id=(select auth.uid()))) with check(exists(select 1 from public.staff_members s where s.user_id=(select auth.uid())));
create function public.magies_category_cycle_guard() returns trigger language plpgsql security invoker set search_path='' as $f$
begin
 perform pg_catalog.pg_advisory_xact_lock(172982311);
 if new.parent_id is not null and exists (
 with recursive ancestors(id,parent_id) as (
 select c.id,c.parent_id from public.categories c where c.id=new.parent_id
 union select c.id,c.parent_id from public.categories c join ancestors a on c.id=a.parent_id
 ) select 1 from ancestors where id=new.id
 ) then raise exception 'Category cannot be its own ancestor'; end if;
 return new;
end $f$;
revoke execute on function public.magies_category_cycle_guard() from public,anon,authenticated;
create trigger magies_category_cycle_guard before insert or update of parent_id on public.categories for each row execute function public.magies_category_cycle_guard();
create index if not exists products_published_created_idx on public.products(created_at desc) where published;
