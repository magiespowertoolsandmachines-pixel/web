alter table public.pages add column if not exists scheduled_for timestamptz,add column if not exists topic_cluster text not null default '',add column if not exists cover_image text not null default '';
create table public.home_sections(id uuid primary key default gen_random_uuid(),title text not null,body text not null default '',link_path text not null default '',link_label text not null default '',position integer not null default 0,published boolean not null default false,created_at timestamptz not null default now(),check(link_path='' or (link_path like '/%' and link_path not like '//%' and position(chr(92) in link_path)=0)));
create table public.resource_assets(id uuid primary key default gen_random_uuid(),title text not null,description text not null default '',asset_type text not null default 'reference' check(asset_type in ('reference','article','glossary','image')),url text not null check(url like 'https://%'),topic text not null default '',published boolean not null default false,created_at timestamptz not null default now());
do $body$ declare t text; begin foreach t in array array['home_sections','resource_assets'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select on public.%I to anon',t);
 execute format('grant select,insert,update,delete on public.%I to authenticated',t);
 execute format('create policy staff_manage on public.%I for all to authenticated using (exists(select 1 from public.staff_members s where s.user_id=(select auth.uid()))) with check (exists(select 1 from public.staff_members s where s.user_id=(select auth.uid())))',t);
 execute format('create policy public_read on public.%I for select to anon,authenticated using (published)',t);
end loop; end $body$;
create index pages_scheduled_idx on public.pages(scheduled_for) where not published and scheduled_for is not null;
