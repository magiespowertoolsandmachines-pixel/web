-- Blog tags for the admin blog editor (applied 2026-12-08).
alter table public.pages add column if not exists tags text[] not null default '{}';
alter table public.pages add constraint pages_tags_limit check (cardinality(tags) <= 20);
