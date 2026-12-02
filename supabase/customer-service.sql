
-- Existing customer records may be linked only by authorized staff after independent verification.
alter table public.customers add column if not exists auth_user_id uuid unique references auth.users(id) on delete set null;
create policy own_customer_record on public.customers for select to authenticated using(auth_user_id=(select auth.uid()));
create policy own_order_record on public.orders for select to authenticated using(exists(select 1 from public.customers c where c.id=customer_id and c.auth_user_id=(select auth.uid())));
create index if not exists orders_customer_idx on public.orders(customer_id);
create table public.order_status_history (
 id uuid primary key default gen_random_uuid(),order_id uuid not null references public.orders(id) on delete cascade,
 previous_status text not null,new_status text not null,created_at timestamptz not null default now()
);
create index order_status_history_order_idx on public.order_status_history(order_id,created_at);
create table public.return_cases (
 id uuid primary key default gen_random_uuid(),order_id uuid not null references public.orders(id) on delete restrict,
 reference text not null unique,reason text not null check(length(trim(reason)) between 1 and 2000),
 status text not null default 'open' check(status in ('open','under_review','resolved','rejected')),
 resolution text not null default '',created_at timestamptz not null default now()
);
create index return_cases_order_idx on public.return_cases(order_id);
do $body$ declare t text; begin foreach t in array array['order_status_history','return_cases'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select,insert,update,delete on public.%I to authenticated',t);
 execute format('create policy staff_manage on public.%I for all to authenticated using (exists(select 1 from public.staff_members s where s.user_id=(select auth.uid()))) with check (exists(select 1 from public.staff_members s where s.user_id=(select auth.uid())))',t);
end loop; end $body$;
create policy own_status_history on public.order_status_history for select to authenticated using(exists(select 1 from public.orders o join public.customers c on c.id=o.customer_id where o.id=order_id and c.auth_user_id=(select auth.uid())));
create function public.magies_order_status_history() returns trigger language plpgsql security invoker set search_path='' as $f$ begin
 if old.status is distinct from new.status then
 insert into public.order_status_history(order_id,previous_status,new_status) values(new.id,old.status,new.status);
 end if; return new;
end $f$;
revoke execute on function public.magies_order_status_history() from public,anon,authenticated;
create trigger magies_order_status_history after update of status on public.orders for each row execute function public.magies_order_status_history();
