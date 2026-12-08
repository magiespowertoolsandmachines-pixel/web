-- Invoice details for the admin Invoice pages (applied 2026-12-08). Additive only.
alter table public.documents
  add column if not exists bill_to_name text not null default '',
  add column if not exists bill_to_email text not null default '',
  add column if not exists bill_to_phone text not null default '',
  add column if not exists bill_to_address text not null default '',
  add column if not exists issue_date date not null default current_date,
  add column if not exists due_date date,
  add column if not exists tax_rate numeric not null default 0,
  add column if not exists subtotal numeric not null default 0,
  add column if not exists notes text not null default '',
  add column if not exists updated_at timestamptz not null default now();
alter table public.documents drop constraint if exists documents_status_check;
alter table public.documents add constraint documents_status_check check (status = any (array['draft','issued','paid','void']));
alter table public.documents add constraint documents_tax_rate_check check (tax_rate >= 0 and tax_rate <= 100);
alter table public.documents add constraint documents_subtotal_check check (subtotal >= 0);
alter table public.documents add constraint documents_due_after_issue check (due_date is null or due_date >= issue_date);
alter table public.documents add constraint documents_text_lengths check (length(bill_to_name) <= 200 and length(bill_to_email) <= 200 and length(bill_to_phone) <= 40 and length(bill_to_address) <= 500 and length(notes) <= 2000 and length(reference) <= 40);
-- Line items live in public.document_items (description, quantity, unit_price; cascade on delete).
