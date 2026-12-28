-- Visitor journeys: where each visit came from, approximate county, phone type, the pages opened and the contact buttons used.
-- Anonymous: no name, phone number, email, IP address or message text is stored. Visits are deleted after 180 days.
-- Run once in the Supabase SQL Editor. Safe to run again.
begin;
create table if not exists public.visits (
  id uuid primary key, visitor_id uuid not null,
  started_at timestamptz not null default now(), last_at timestamptz not null default now(),
  source text not null default 'Direct or unknown', medium text not null default '', campaign text not null default '', ad text not null default '', keyword text not null default '',
  referrer text not null default '', landing_path text not null default '/', device text not null default '',
  county text not null default '', system text not null default '', browser text not null default '', returning_visitor boolean not null default false,
  events integer not null default 0, pages integer not null default 0, whatsapp integer not null default 0, calls integer not null default 0, carts integer not null default 0,
  checkout boolean not null default false, ordered boolean not null default false, paid boolean not null default false
);
create table if not exists public.visit_events (
  id bigint generated always as identity primary key, visit_id uuid not null references public.visits(id) on delete cascade,
  at timestamptz not null default now(), kind text not null, path text not null default '/', label text not null default ''
);
create index if not exists visits_started on public.visits(started_at desc);
create index if not exists visits_visitor on public.visits(visitor_id, started_at);
create index if not exists visit_events_visit on public.visit_events(visit_id, id);
create index if not exists visit_events_contact on public.visit_events(at) where kind in ('whatsapp','call');

alter table public.visits enable row level security;
alter table public.visit_events enable row level security;
revoke all on public.visits, public.visit_events from public, anon, authenticated;
grant select on public.visits, public.visit_events to authenticated;
drop policy if exists staff_read on public.visits;
drop policy if exists staff_read on public.visit_events;
create policy staff_read on public.visits for select to authenticated using (exists(select 1 from public.staff_members s where s.user_id=(select auth.uid())));
create policy staff_read on public.visit_events for select to authenticated using (exists(select 1 from public.staff_members s where s.user_id=(select auth.uid())));

-- The website can only add events through this function. It cannot read anything back.
create or replace function public.record_visit(p jsonb) returns void language plpgsql security definer set search_path='' as $$
declare v_id uuid; v_kind text := p->>'kind'; v_n integer;
begin
  if v_kind is null or v_kind not in ('page','whatsapp','call','email','directions','cart','checkout','order_whatsapp','paid') then return; end if;
  begin v_id := (p->>'sid')::uuid; perform (p->>'vid')::uuid; exception when others then return; end;
  if v_id is null or p->>'vid' is null then return; end if;
  select events into v_n from public.visits where id=v_id;
  if not found then
    -- Protects the database if someone floods the website.
    if (select count(*) from public.visits where started_at > now()-interval '1 minute') >= 600 then return; end if;
    insert into public.visits(id,visitor_id,source,medium,campaign,ad,keyword,county,system,browser,returning_visitor,referrer,landing_path,device)
    values(v_id,(p->>'vid')::uuid,left(coalesce(nullif(p->>'source',''),'Direct or unknown'),60),left(coalesce(p->>'medium',''),40),left(coalesce(p->>'campaign',''),80),left(coalesce(p->>'ad',''),80),left(coalesce(p->>'keyword',''),80),left(coalesce(p->>'county',''),40),left(coalesce(p->>'system',''),20),left(coalesce(p->>'browser',''),30),exists(select 1 from public.visits o where o.visitor_id=(p->>'vid')::uuid),left(coalesce(p->>'referrer',''),120),left(coalesce(nullif(p->>'landing',''),'/'),200),left(coalesce(p->>'device',''),12))
    on conflict (id) do nothing;
  elsif v_n >= 300 then return;
  end if;
  insert into public.visit_events(visit_id,kind,path,label) values(v_id,v_kind,left(coalesce(nullif(p->>'path',''),'/'),200),left(coalesce(p->>'label',''),120));
  update public.visits set last_at=now(), events=events+1,
    pages=pages+(v_kind='page')::int, whatsapp=whatsapp+(v_kind='whatsapp')::int, calls=calls+(v_kind='call')::int, carts=carts+(v_kind='cart')::int,
    checkout=checkout or v_kind='checkout', ordered=ordered or v_kind='order_whatsapp', paid=paid or v_kind='paid' where id=v_id;
  if random()<0.002 then delete from public.visits where last_at < now()-interval '180 days'; end if;
end $$;
revoke all on function public.record_visit(jsonb) from public;
grant execute on function public.record_visit(jsonb) to anon, authenticated;

-- Totals for the admin page. Runs with the staff member's own access, so anyone else sees nothing.
-- The list of sources always covers everything; the rest follows the chosen source.
create or replace function public.visit_report(p_from timestamptz, p_source text default '') returns jsonb language sql stable security invoker set search_path='' as $$
  with everything as (select *, (whatsapp>0 or calls>0) contacted from public.visits where started_at>=p_from),
  v as (select * from everything where p_source='' or source=p_source),
  d as (
    select x.dim, x.val, count(*) visits, count(distinct e.visitor_id) visitors, count(*) filter(where e.whatsapp>0) whatsapp, count(*) filter(where e.calls>0) calls, count(*) filter(where e.contacted) contacts, count(*) filter(where e.carts>0) carts, count(*) filter(where e.checkout) checkouts, count(*) filter(where e.ordered or e.paid) orders
    from v e cross join lateral (values
      ('county',coalesce(nullif(e.county,''),'Unknown')),('system',coalesce(nullif(e.system,''),'Other')),('browser',coalesce(nullif(e.browser,''),'Other')),
      ('campaign',e.campaign),('ad',e.ad),('keyword',e.keyword),('landing',e.landing_path),
      ('hour',to_char(e.started_at at time zone 'Africa/Nairobi','HH24')),('day',to_char(e.started_at at time zone 'Africa/Nairobi','ID')),
      ('visitor',case when e.returning_visitor then 'Came back' else 'First visit' end)) x(dim,val)
    where x.val<>'' group by x.dim,x.val),
  ranked as (select *, row_number() over(partition by dim order by contacts desc, visits desc, val) n from d),
  s as (select source val, count(*) visits, count(distinct visitor_id) visitors, count(*) filter(where whatsapp>0) whatsapp, count(*) filter(where calls>0) calls, count(*) filter(where contacted) contacts, count(*) filter(where carts>0) carts, count(*) filter(where checkout) checkouts, count(*) filter(where ordered or paid) orders from everything group by source),
  t as (select e.label val, count(distinct e.visit_id) contacts from public.visit_events e join v on v.id=e.visit_id where e.kind in ('whatsapp','call') and e.label<>'' group by e.label order by contacts desc, e.label limit 15)
  select jsonb_build_object(
    'sources',coalesce((select jsonb_agg(to_jsonb(s) order by s.visits desc,s.val) from s),'[]'::jsonb),
    'groups',coalesce((select jsonb_object_agg(g.dim,g.items) from (select dim, jsonb_agg(to_jsonb(ranked)-'dim'-'n' order by n) items from ranked where n<=50 group by dim) g),'{}'::jsonb),
    'products',coalesce((select jsonb_agg(to_jsonb(t)) from t),'[]'::jsonb))
$$;
revoke all on function public.visit_report(timestamptz,text) from public, anon;
grant execute on function public.visit_report(timestamptz,text) to authenticated;

-- Tell visitors about it in the privacy policy.
update public.pages set body=replace(body,'such as your device and browser type, used to keep the website secure and working','such as your device, browser type and the pages and products you view, used to keep the website working, measure visits and support our advertising') where slug='privacy-policy' and position('such as your device, browser type and the pages and products you view, used to keep the website working, measure visits and support our advertising' in body)=0;
update public.pages set body=replace(body,'We use essential browser storage to keep you signed in and to remember your cart. We do not use it for advertising.','We use essential browser storage to keep you signed in and to remember your cart. We also use Google Analytics, Google Ads and the Meta Pixel (Facebook and Instagram). They use cookies or similar technology to measure visits, show our ads and tell us whether an ad led to a visit or an order. If you enter your email, phone number or address on our website, Google may receive it in a scrambled (hashed) form to match ads with orders. You can block or delete cookies in your browser settings, and change your ad choices in your Google and Facebook account settings.') where slug='privacy-policy' and position('We use essential browser storage to keep you signed in and to remember your cart. We also use Google Analytics, Google Ads and the Meta Pixel (Facebook and Instagram). They use cookies or similar technology to measure visits, show our ads and tell us whether an ad led to a visit or an order. If you enter your email, phone number or address on our website, Google may receive it in a scrambled (hashed) form to match ads with orders. You can block or delete cookies in your browser settings, and change your ad choices in your Google and Facebook account settings.' in body)=0;
update public.pages set body=replace(body,'**We never sell your personal information.**','We also use advertising and analytics services from Google and Meta, described under Cookies and browser storage. **We never sell your personal information.**') where slug='privacy-policy' and position('We also use advertising and analytics services from Google and Meta, described under Cookies and browser storage. **We never sell your personal information.**' in body)=0;
update public.pages set body=case when position('
## How long we keep it' in body)>0 then replace(body,'
## How long we keep it','
## How we measure visits
We record how visits to our website go, so we know which adverts and pages help customers. For each visit we store where you came from (for example Google, Facebook or a direct visit), the pages you open, the type of phone or computer and browser, the approximate county your internet connection appears to be in, and whether you tap the WhatsApp, call or cart buttons. We use your IP address for a moment to estimate the county and do not keep it. County estimates use IP Geolocation by DB-IP (https://db-ip.com). A random number kept in your browser links your visits together. We do not store your name, phone number, IP address or the text of your messages in these records, and we delete them after 180 days. If your browser sends a Do Not Track or Global Privacy Control signal, we do not record your visits.
## How long we keep it') else body||'
## How we measure visits
We record how visits to our website go, so we know which adverts and pages help customers. For each visit we store where you came from (for example Google, Facebook or a direct visit), the pages you open, the type of phone or computer and browser, the approximate county your internet connection appears to be in, and whether you tap the WhatsApp, call or cart buttons. We use your IP address for a moment to estimate the county and do not keep it. County estimates use IP Geolocation by DB-IP (https://db-ip.com). A random number kept in your browser links your visits together. We do not store your name, phone number, IP address or the text of your messages in these records, and we delete them after 180 days. If your browser sends a Do Not Track or Global Privacy Control signal, we do not record your visits.' end where slug='privacy-policy' and position('How we measure visits' in body)=0;
commit;
notify pgrst, 'reload schema';
-- Every value should be true.
select to_regclass('public.visits') is not null as visits_table, to_regclass('public.visit_events') is not null as events_table,
  has_function_privilege('anon','public.record_visit(jsonb)','execute') as website_can_record, not has_table_privilege('anon','public.visits','select') as public_cannot_read,
  exists(select 1 from public.pages where slug='privacy-policy' and position('How we measure visits' in body)>0) as privacy_updated;
