
-- Monthly payment record totals (not accounting revenue recognition).
create view public.monthly_paid_payments with (security_invoker=true) as
select date_trunc('month',created_at at time zone 'Africa/Nairobi')::date as month,
sum(amount) as total,count(*) as payment_count from public.payments where status='paid' group by 1;
revoke all on public.monthly_paid_payments from anon,authenticated;
grant select on public.monthly_paid_payments to authenticated;
-- Itemized sales document drafts.
create table public.document_items (
id uuid primary key default gen_random_uuid(),
document_id uuid not null references public.documents(id) on delete cascade,
description text not null check(length(description) between 1 and 500),
quantity integer not null check(quantity>0),
unit_price numeric(14,2) not null check(unit_price>=0),
created_at timestamptz not null default now()
);
create index document_items_document_idx on public.document_items(document_id);
alter table public.document_items enable row level security;
revoke all on public.document_items from anon,authenticated;
grant select,insert,update,delete on public.document_items to authenticated;
create policy staff_manage on public.document_items for all to authenticated using (exists(select 1 from public.staff_members s where s.user_id=(select auth.uid()))) with check (exists(select 1 from public.staff_members s where s.user_id=(select auth.uid())));
revoke execute on function public.rls_auto_enable() from public,anon,authenticated;
