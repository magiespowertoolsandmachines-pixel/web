-- 2026-12-08: website checkout with Paystack, plus admin-managed checkout upsells.
-- Prices are always set here in the database (never trusted from the browser).

-- Orders: customer, delivery and payment details for website checkout.
alter table public.orders
  add column if not exists customer_name text,
  add column if not exists phone text,
  add column if not exists email text,
  add column if not exists delivery_method text,
  add column if not exists delivery_area text,
  add column if not exists delivery_address text,
  add column if not exists notes text,
  add column if not exists subtotal numeric not null default 0,
  add column if not exists discount_total numeric not null default 0,
  add column if not exists currency text not null default 'KES',
  add column if not exists payment_status text not null default 'unpaid',
  add column if not exists paid_at timestamptz,
  add column if not exists source text not null default 'admin',
  add column if not exists updated_at timestamptz not null default now();
do $$ begin
  alter table public.orders add constraint orders_payment_status_check check (payment_status in ('unpaid','paid','failed','refunded'));
exception when duplicate_object then null; end $$;

alter table public.order_items
  add column if not exists product_name text,
  add column if not exists product_slug text,
  add column if not exists list_price numeric,
  add column if not exists is_upsell boolean not null default false,
  add column if not exists upsell_id uuid;

alter table public.payments
  add column if not exists channel text,
  add column if not exists gateway text,
  add column if not exists gateway_response jsonb,
  add column if not exists paid_at timestamptz;
alter table public.payments drop constraint if exists payments_method_check;
alter table public.payments add constraint payments_method_check check (method in ('mpesa','card','bank','cash','paystack'));

-- Upsells chosen in the admin: offer a product at checkout always, or when the cart holds a category or product.
create table if not exists public.checkout_upsells (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  trigger_type text not null default 'always' check (trigger_type in ('always','category','product')),
  trigger_category_id uuid references public.categories(id) on delete cascade,
  trigger_product_id uuid references public.products(id) on delete cascade,
  pitch text,
  discount_percent integer not null default 0 check (discount_percent between 0 and 50),
  sort integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (trigger_type <> 'category' or trigger_category_id is not null),
  check (trigger_type <> 'product' or trigger_product_id is not null),
  check (trigger_product_id is null or trigger_product_id <> product_id)
);
create index if not exists checkout_upsells_product_idx on public.checkout_upsells(product_id);
alter table public.checkout_upsells enable row level security;
drop policy if exists staff_manage on public.checkout_upsells;
create policy staff_manage on public.checkout_upsells for all to authenticated
  using (exists (select 1 from public.staff_members s where s.user_id = (select auth.uid())))
  with check (exists (select 1 from public.staff_members s where s.user_id = (select auth.uid())));
drop policy if exists visible_upsells on public.checkout_upsells;
create policy visible_upsells on public.checkout_upsells for select to anon, authenticated
  using (active and exists (select 1 from public.products p where p.id = product_id and p.published and not p.is_demo));
grant select on public.checkout_upsells to anon, authenticated;
grant insert, update, delete on public.checkout_upsells to authenticated;

-- Normalise a Kenyan mobile number to 2547XXXXXXXX / 2541XXXXXXXX, or null.
create or replace function public.ke_phone(p text) returns text language sql immutable set search_path=public as $$
  select case
    when d ~ '^254[17][0-9]{8}$' then d
    when d ~ '^0[17][0-9]{8}$' then '254' || substr(d, 2)
    when d ~ '^[17][0-9]{8}$' then '254' || d
    else null end
  from (select regexp_replace(coalesce(p,''), '[^0-9]', '', 'g') d) x
$$;

-- (Updated the same day: p_channel adds "Checkout via WhatsApp" orders.)
-- Create a website order. Called by the storefront server (anon key is enough): prices come from the products table.
drop function if exists public.create_checkout_order(jsonb,jsonb,jsonb);
create or replace function public.create_checkout_order(p_items jsonb, p_customer jsonb, p_upsells jsonb default '[]'::jsonb, p_channel text default 'paystack')
returns jsonb language plpgsql security definer set search_path=public as $$
declare
  v_name text := btrim(coalesce(p_customer->>'name',''));
  v_phone text := ke_phone(p_customer->>'phone');
  v_email text := nullif(lower(btrim(coalesce(p_customer->>'email',''))),'');
  v_method text := coalesce(nullif(p_customer->>'delivery_method',''),'delivery');
  v_area text := left(btrim(coalesce(p_customer->>'area','')),120);
  v_address text := left(btrim(coalesce(p_customer->>'address','')),300);
  v_notes text := left(btrim(coalesce(p_customer->>'notes','')),500);
  v_ref text; v_order uuid; v_customer uuid;
  v_sub numeric := 0; v_disc numeric := 0; v_lines jsonb := '[]'::jsonb;
  it jsonb; up jsonb; pr record; u record; q int; unit numeric; cart_ids uuid[] := '{}'; cart_cats uuid[] := '{}';
begin
  if length(v_name) < 2 or length(v_name) > 80 then raise exception 'Please enter your full name'; end if;
  if v_phone is null then raise exception 'Please enter a valid Kenyan phone number'; end if;
  if v_email is not null and v_email !~ '^[^@\s]+@[^@\s]+\.[a-z]{2,}$' then raise exception 'Please check your email address'; end if;
  if p_channel not in ('paystack','whatsapp') then raise exception 'Unknown checkout channel'; end if;
  if v_method not in ('delivery','pickup') then raise exception 'Choose delivery or pickup'; end if;
  if v_method = 'delivery' and length(v_area) < 2 then raise exception 'Please enter your town or area for delivery'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 30 then raise exception 'Your cart is empty'; end if;
  if (select count(*) from orders where phone = v_phone and payment_status = 'unpaid' and created_at > now() - interval '1 hour') >= 15 then
    raise exception 'Too many unpaid orders. Please call or WhatsApp us on +254 728 901605';
  end if;

  v_ref := 'MAG-' || to_char(now() at time zone 'Africa/Nairobi','YYMMDD') || '-' || upper(substr(md5(gen_random_uuid()::text),1,6));
  select id into v_customer from customers where phone = v_phone and auth_user_id is null order by created_at desc limit 1;
  if v_customer is null then insert into customers(name,email,phone) values (v_name,v_email,v_phone) returning id into v_customer;
  else update customers set name = v_name, email = coalesce(v_email, email) where id = v_customer; end if;
  insert into orders(customer_id, reference, status, total, customer_name, phone, email, delivery_method, delivery_area, delivery_address, notes, source)
    values (v_customer, v_ref, 'pending', 0, v_name, v_phone, v_email, v_method, v_area, v_address, v_notes, case when p_channel = 'whatsapp' then 'whatsapp-checkout' else 'website-checkout' end) returning id into v_order;

  for it in select * from jsonb_array_elements(p_items) loop
    q := least(greatest(coalesce((it->>'qty')::int,1),1),99);
    select p.id, p.name, p.slug, p.price, p.sale_price, p.category_id into pr from products p
      where p.slug = it->>'slug' and p.published and not p.is_demo;
    if pr.id is null then raise exception 'A product in your cart is no longer available. Please refresh the page'; end if;
    if pr.id = any(cart_ids) then continue; end if;
    unit := case when coalesce(pr.sale_price,0) > 0 and pr.sale_price < pr.price then pr.sale_price else pr.price end;
    if coalesce(unit,0) <= 0 then raise exception '% has no online price. Please call or WhatsApp us to order it', pr.name; end if;
    insert into order_items(order_id, product_id, quantity, unit_price, product_name, product_slug, list_price)
      values (v_order, pr.id, q, unit, pr.name, pr.slug, pr.price);
    v_sub := v_sub + unit * q; cart_ids := cart_ids || pr.id; cart_cats := cart_cats || pr.category_id;
    v_lines := v_lines || jsonb_build_object('name', pr.name, 'qty', q, 'unit', unit);
  end loop;

  for up in select * from jsonb_array_elements(coalesce(p_upsells,'[]'::jsonb)) loop
    select cu.id, cu.discount_percent, p.id pid, p.name, p.slug, p.price, p.sale_price into u
      from checkout_upsells cu join products p on p.id = cu.product_id
      where cu.id::text = (up#>>'{}') and cu.active and p.published and not p.is_demo
        and (cu.trigger_type = 'always' or (cu.trigger_type = 'category' and cu.trigger_category_id = any(cart_cats))
             or (cu.trigger_type = 'product' and cu.trigger_product_id = any(cart_ids)));
    if u.id is null or u.pid = any(cart_ids) then continue; end if;
    unit := case when coalesce(u.sale_price,0) > 0 and u.sale_price < u.price then u.sale_price else u.price end;
    if coalesce(unit,0) <= 0 then continue; end if;
    v_disc := v_disc + round(unit * u.discount_percent / 100.0);
    unit := unit - round(unit * u.discount_percent / 100.0);
    insert into order_items(order_id, product_id, quantity, unit_price, product_name, product_slug, list_price, is_upsell, upsell_id)
      values (v_order, u.pid, 1, unit, u.name, u.slug, u.price, true, u.id);
    v_sub := v_sub + unit; cart_ids := cart_ids || u.pid;
    v_lines := v_lines || jsonb_build_object('name', u.name, 'qty', 1, 'unit', unit, 'upsell', true);
  end loop;

  update orders set subtotal = v_sub, discount_total = v_disc, total = v_sub where id = v_order;
  if p_channel = 'paystack' then
    insert into payments(order_id, reference, method, status, amount, gateway) values (v_order, v_ref, 'paystack', 'pending', v_sub, 'paystack');
  end if;
  return jsonb_build_object('reference', v_ref, 'amount', v_sub, 'email', v_email, 'phone', v_phone, 'name', v_name, 'lines', v_lines,
    'delivery_method', v_method, 'area', v_area, 'address', v_address, 'notes', v_notes, 'channel', p_channel);
end $$;
revoke all on function public.create_checkout_order(jsonb,jsonb,jsonb,text) from public;
grant execute on function public.create_checkout_order(jsonb,jsonb,jsonb,text) to anon, authenticated;

-- Mark an order paid after the storefront server has verified the payment with Paystack. Service role only.
create or replace function public.confirm_checkout_payment(p_reference text, p_amount numeric, p_channel text, p_paid_at timestamptz, p_gateway jsonb)
returns jsonb language plpgsql security definer set search_path=public as $$
declare o record; v_method text;
begin
  select * into o from orders where reference = p_reference for update;
  if o.id is null then raise exception 'Unknown order %', p_reference; end if;
  if o.payment_status = 'paid' then return jsonb_build_object('reference', o.reference, 'status', 'already_paid'); end if;
  if p_amount < o.total then
    update payments set status = 'failed', gateway_response = p_gateway where order_id = o.id and reference = p_reference;
    raise exception 'Amount paid (%) is less than the order total (%)', p_amount, o.total;
  end if;
  v_method := case p_channel when 'mobile_money' then 'mpesa' when 'card' then 'card' when 'bank' then 'bank' when 'bank_transfer' then 'bank' else 'paystack' end;
  update payments set status = 'paid', method = v_method, channel = p_channel, gateway_response = p_gateway, paid_at = coalesce(p_paid_at, now())
    where order_id = o.id and reference = p_reference;
  update orders set payment_status = 'paid', paid_at = coalesce(p_paid_at, now()), status = 'confirmed', updated_at = now() where id = o.id;
  insert into order_status_history(order_id, previous_status, new_status) values (o.id, o.status, 'confirmed');
  return jsonb_build_object('reference', o.reference, 'status', 'paid');
end $$;
revoke all on function public.confirm_checkout_payment(text,numeric,text,timestamptz,jsonb) from public, anon, authenticated;
grant execute on function public.confirm_checkout_payment(text,numeric,text,timestamptz,jsonb) to service_role;
