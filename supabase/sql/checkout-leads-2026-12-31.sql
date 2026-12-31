-- What a visitor types at checkout or on an /order/ page, kept so staff can call people who did not finish.
-- Visitors can only send details through save_checkout_lead. Only staff can read, change or delete them.
create table if not exists public.checkout_leads(
  id uuid primary key default gen_random_uuid(),
  customer_name text, phone text, email text,
  delivery_method text, delivery_area text, delivery_address text, notes text,
  products text, items jsonb not null default '[]'::jsonb, total numeric not null default 0 check (total >= 0),
  status text not null default 'new' check (status in ('new','called','ordered','not_interested')),
  staff_note text, source text not null default 'admin', came_from text, order_reference text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists checkout_leads_created on public.checkout_leads(created_at desc);
create index if not exists checkout_leads_phone on public.checkout_leads(phone);
alter table public.checkout_leads enable row level security;
revoke all on public.checkout_leads from anon, authenticated;
grant select, insert, update, delete on public.checkout_leads to authenticated;
drop policy if exists staff_manage on public.checkout_leads;
create policy staff_manage on public.checkout_leads for all to authenticated
  using (exists(select 1 from staff_members s where s.user_id = (select auth.uid())))
  with check (exists(select 1 from staff_members s where s.user_id = (select auth.uid())));

create or replace function public.save_checkout_lead(p_key uuid, p jsonb) returns void
language plpgsql security definer set search_path to 'public' as $$
declare v_phone text := ke_phone(p->>'phone'); v_src text := 'checkout'; v_items jsonb := '[]'; v_names text; v_total numeric := 0; v_id uuid; v_ref text; f landing_offers;
  t record;
begin
  if p_key is null or v_phone is null or length(p::text) > 8000 then return; end if;
  select left(btrim(p->>'name'),80) as name, left(btrim(p->>'email'),120) as email, case when p->>'delivery_method'='pickup' then 'pickup' else 'delivery' end as dm,
    left(btrim(p->>'area'),120) as area, left(btrim(p->>'address'),300) as address, left(btrim(p->>'notes'),500) as notes, left(btrim(p->>'from'),60) as came into t;
  -- Names and prices always come from the shop's own records.
  if coalesce(p->>'page','') <> '' then
    select * into f from landing_offers where page = p->>'page' and option_key = coalesce(nullif(p->>'option',''),'main');
    if f.page is null then return; end if;
    v_src := 'landing-'||f.page;
    select coalesce(jsonb_agg(jsonb_build_object('slug',i->>'slug','name',i->>'name','qty',1,'price',landing_item_price(i))),'[]'), coalesce(sum(landing_item_price(i)),0) into v_items, v_total from jsonb_array_elements(f.items) i;
    v_names := f.title;
  elsif jsonb_typeof(p->'items') = 'array' then
    select coalesce(jsonb_agg(jsonb_build_object('slug',x.slug,'name',x.name,'qty',x.qty,'price',x.price)),'[]'), string_agg(x.qty||' x '||x.name, ', '), coalesce(sum(x.qty*x.price),0) into v_items, v_names, v_total
    from (select pr.slug, pr.name, case when pr.sale_price > 0 and pr.sale_price < pr.price then pr.sale_price else pr.price end as price,
        case when i->>'qty' ~ '^\d{1,2}$' then greatest(1,(i->>'qty')::int) else 1 end as qty
      from jsonb_array_elements(p->'items') with ordinality a(i,n) join products pr on pr.slug = i->>'slug' and pr.published where n <= 30) x;
  end if;
  select reference into v_ref from orders where phone = v_phone and created_at > now() - interval '15 minutes' order by created_at desc limit 1;
  -- One open record for each person and page in a day, so typing again does not make a second one.
  select id into v_id from checkout_leads where phone = v_phone and source = v_src and (status = 'new' or (v_ref is not null and order_reference = v_ref)) and created_at > now() - interval '1 day' order by created_at desc limit 1;
  if v_id is null then select id into v_id from checkout_leads where id = p_key and status = 'new' and created_at > now() - interval '1 day'; end if;
  if v_id is not null then
    update checkout_leads set customer_name = coalesce(nullif(t.name,''),customer_name), phone = v_phone, email = coalesce(nullif(t.email,''),email), delivery_method = t.dm,
      delivery_area = coalesce(nullif(t.area,''),delivery_area), delivery_address = coalesce(nullif(t.address,''),delivery_address), notes = coalesce(nullif(t.notes,''),notes),
      products = coalesce(v_names,products), items = case when v_names is null then items else v_items end, total = case when v_names is null then total else v_total end,
      status = case when v_ref is not null then 'ordered' else status end, order_reference = coalesce(v_ref,order_reference), updated_at = now() where id = v_id;
    return;
  end if;
  if (select count(*) from checkout_leads where phone = v_phone and created_at > now() - interval '1 day') >= 8
    or (select count(*) from checkout_leads where source <> 'admin' and created_at > now() - interval '1 hour') >= 200
    or exists(select 1 from checkout_leads where id = p_key) then return; end if;
  insert into checkout_leads(id,customer_name,phone,email,delivery_method,delivery_area,delivery_address,notes,products,items,total,status,source,came_from,order_reference)
    values(p_key,nullif(t.name,''),v_phone,nullif(t.email,''),t.dm,nullif(t.area,''),nullif(t.address,''),nullif(t.notes,''),v_names,v_items,v_total,case when v_ref is null then 'new' else 'ordered' end,v_src,nullif(t.came,''),v_ref);
end $$;
revoke all on function public.save_checkout_lead(uuid,jsonb) from public;
grant execute on function public.save_checkout_lead(uuid,jsonb) to anon, authenticated, service_role;

-- The person finished: the open record is marked, so nobody calls about it as unfinished.
create or replace function public.close_checkout_lead() returns trigger language plpgsql security definer set search_path to 'public' as $$
begin
  update checkout_leads set status = 'ordered', order_reference = new.reference, updated_at = now() where phone = new.phone and status in ('new','called') and created_at > now() - interval '3 days';
  return new;
exception when others then raise warning 'checkout lead not closed for %: %', new.reference, sqlerrm; return new;
end $$;
revoke all on function public.close_checkout_lead() from public, anon, authenticated;
drop trigger if exists orders_close_checkout_lead on public.orders;
create trigger orders_close_checkout_lead after insert on public.orders for each row execute function public.close_checkout_lead();
