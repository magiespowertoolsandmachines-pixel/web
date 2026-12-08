-- Homepage New arrivals flag (applied 2026-12-08)
alter table public.products add column if not exists new_arrival boolean not null default false;
