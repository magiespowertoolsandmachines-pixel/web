alter table public.inquiries add column if not exists reply_email text not null default '';
create or replace function public.magies_inquiry_limit() returns trigger language plpgsql security invoker set search_path='' as $f$ begin
 if (select auth.uid()) is null or new.user_id<>(select auth.uid()) then raise exception 'Sign-in required'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.user_id::text,0));
 if (select count(*) from public.inquiries where user_id=new.user_id and created_at>now()-interval '1 hour')>=5 then raise exception 'Enquiry limit reached. Try again later.';end if;
 new.created_at=now();new.reply_email=coalesce((select auth.jwt())->>'email','');
 if new.reply_email='' then raise exception 'Email sign-in required';end if;
 return new;end $f$;
revoke execute on function public.magies_inquiry_limit() from public,anon,authenticated;