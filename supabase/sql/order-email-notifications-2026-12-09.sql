-- 2026-12-09: order emails. When an order becomes paid, or a WhatsApp checkout order is saved with its total,
-- the database calls the order-notify edge function, which emails the shop (magiespowertoolsandmachines@gmail.com,
-- or ORDER_NOTIFY_TO) and, if given, the customer. Needs the edge function secret RESEND_API_KEY.
-- The call is authenticated with ops_tokens(name='order-notify'); the token value is never committed.
insert into public.ops_tokens(name, token) values ('order-notify', encode(gen_random_bytes(24),'hex'))
  on conflict (name) do nothing;
create or replace function public.notify_order_email() returns trigger language plpgsql security definer set search_path=public, extensions as $$
declare tok text;
begin
  if (new.payment_status = 'paid' and old.payment_status is distinct from 'paid')
     or (new.source = 'whatsapp-checkout' and coalesce(old.total,0) = 0 and new.total > 0) then
    select token into tok from ops_tokens where name = 'order-notify';
    if tok is not null then
      perform net.http_post(
        url := 'https://uqnwusplfgrziuhmvjwi.supabase.co/functions/v1/order-notify',
        body := jsonb_build_object('reference', new.reference),
        headers := jsonb_build_object('Content-Type','application/json','x-notify-token', tok),
        timeout_milliseconds := 15000);
    end if;
  end if;
  return new;
exception when others then
  raise warning 'order email not queued for %: %', new.reference, sqlerrm;
  return new;
end $$;
revoke all on function public.notify_order_email() from public, anon, authenticated;
drop trigger if exists orders_notify_email on public.orders;
create trigger orders_notify_email after update of payment_status, total on public.orders
  for each row execute function public.notify_order_email();
