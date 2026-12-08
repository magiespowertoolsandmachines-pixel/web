-- 2026-12-08: the site uses no em dashes (U+2014) or en dashes (U+2013).
-- Existing content was cleaned with strip_dashes(); the old rows are in dash_cleanup_backup (staff only).
-- The zz_no_dashes triggers clean any dash typed into the admin or imported later.
create or replace function public.strip_dashes(t text) returns text language sql immutable set search_path=public as $$
select regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(regexp_replace(t,
  '(\d)\s*[–—]\s*(\d)', '\1-\2', 'g'),
  '\s+[–—]\s+Price in Kenya', ' Price in Kenya', 'g'),
  ' in Kenya\s+[–—]\s+Prices', ' Prices in Kenya', 'g'),
  '\s+[–—]\s+we deliver', '. We deliver', 'g'),
  '\s+[–—]\s+buy cutting', '. Buy cutting', 'g'),
  '\s+[–—]\s+your total head', '. Your total head', 'g'),
  '\s+[–—]\s+needs a three-phase', ', which needs a three-phase', 'g'),
  'emptying\s+[–—]\s+', 'emptying: ', 'g'),
  '(pumps|machines|equipment)\s+[–—]\s+', '\1: ', 'g'),
  '(^|\n)[ \t]*[–—][ \t]*', '\1- ', 'g'),
  '\s*[–—]\s*', ', ', 'g'),
  ',\s*,', ',', 'g')
$$;
create table if not exists public.dash_cleanup_backup(tbl text, row_data jsonb, created_at timestamptz default now());
alter table public.dash_cleanup_backup enable row level security;
revoke all on public.dash_cleanup_backup from anon, authenticated;
create or replace function public.no_dashes_trg() returns trigger language plpgsql set search_path=public as $$
begin
  if to_jsonb(new)::text ~ '[–—]' then new := jsonb_populate_record(new, strip_dashes(to_jsonb(new)::text)::jsonb); end if;
  return new;
end $$;
do $$ declare t text; begin
  foreach t in array array['products','categories','brands','pages','home_sections','site_info_navigation','product_variations'] loop
    execute format('drop trigger if exists zz_no_dashes on public.%I', t);
    execute format('create trigger zz_no_dashes before insert or update on public.%I for each row execute function public.no_dashes_trg()', t);
  end loop; end $$;
