
alter table public.pages add column if not exists parent_slug text not null default '', add column if not exists summary text not null default '', add column if not exists faqs jsonb not null default '[]'::jsonb;
create table public.authors(id uuid primary key default gen_random_uuid(),name text not null,slug text not null unique,bio text not null default '',published boolean not null default false,created_at timestamptz not null default now());
create table public.content_links(id uuid primary key default gen_random_uuid(),source_slug text not null references public.pages(slug) on update cascade on delete cascade,target_slug text not null references public.pages(slug) on update cascade on delete cascade,anchor_text text not null default '',created_at timestamptz not null default now(),unique(source_slug,target_slug),check(source_slug<>target_slug));
create table public.content_revisions(id uuid primary key default gen_random_uuid(),page_id uuid not null references public.pages(id) on delete cascade,snapshot jsonb not null,created_at timestamptz not null default now());
create index content_revisions_page_idx on public.content_revisions(page_id);
create index content_links_target_idx on public.content_links(target_slug);
do $body$ declare t text; begin foreach t in array array['authors','content_links','content_revisions'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from anon,authenticated',t);
 execute format('grant select,insert,update,delete on public.%I to authenticated',t);
 execute format('create policy staff_manage on public.%I for all to authenticated using (exists(select 1 from public.staff_members s where s.user_id=(select auth.uid()))) with check (exists(select 1 from public.staff_members s where s.user_id=(select auth.uid())))',t);
end loop; end $body$;
grant select on public.authors,public.content_links to anon;
create policy public_authors on public.authors for select to anon,authenticated using(published);
create policy public_content_links on public.content_links for select to anon,authenticated using(exists(select 1 from public.pages p where p.slug=source_slug and p.published) and exists(select 1 from public.pages p where p.slug=target_slug and p.published));
create function public.magies_page_revision() returns trigger language plpgsql security invoker set search_path='' as $f$ begin
 insert into public.content_revisions(page_id,snapshot) values(old.id,to_jsonb(old));
 new.modified_at=now();
 if new.published and not old.published then new.published_at=now(); end if;
 return new;
end $f$;
revoke execute on function public.magies_page_revision() from public,anon,authenticated;
create trigger magies_page_revision before update on public.pages for each row execute function public.magies_page_revision();
insert into public.pages(slug,title,content_type,published,noindex) values ('resources','Resources','hub',false,true),('applications','Applications','hub',false,true),('manuals','Manuals and Datasheets','hub',false,true),('new-arrivals','New Arrivals','hub',false,true),('offers','Special Offers','hub',false,true),('calculators','Calculators','hub',false,true) on conflict(slug) do nothing;
