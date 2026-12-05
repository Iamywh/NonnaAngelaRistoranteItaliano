-- Private receipt capabilities: no customer data or tokens readable via public clients.
create table public.reservation_receipts (
 token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'),
 reservation_id uuid not null unique references public.reservations(id) on delete cascade,
 language text not null default 'es',
 created_at timestamptz not null default now(),
 email_to text,
 email_attempts integer not null default 0,
 email_claimed_at timestamptz,
 email_sent_at timestamptz,
 telegram_claimed_at timestamptz
);
alter table public.reservation_receipts enable row level security;
revoke all on public.reservation_receipts from public, anon, authenticated;
grant select, insert, update on public.reservation_receipts to service_role;

-- Only the Edge Function may call this atomic create + receipt operation.
create or replace function public.create_automatic_reservation(p_booking jsonb, p_token_hash text, p_language text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare v_id uuid; v_result jsonb;
begin
 if p_token_hash is null or p_token_hash !~ '^[0-9a-f]{64}$' then raise exception 'Invalid token'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_token_hash, 0));
 select reservation_id into v_id from public.reservation_receipts where token_hash=p_token_hash;
 if v_id is null then
  if exists(select 1 from public.reservation_slot_blocks where reservation_date=(p_booking->>'reservation_date')::date and reservation_time=left(p_booking->>'reservation_time',5)) then
   raise exception 'Slot blocked';
  end if;
  -- Abuse protection per contact, not a limit on covers or service capacity.
  perform pg_advisory_xact_lock(hashtextextended(p_booking->>'customer_phone', 1));
  if (select count(*) from public.reservations where customer_phone=p_booking->>'customer_phone' and created_at > now()-interval '1 hour') >= 5 then raise exception 'Too many requests'; end if;
  insert into public.reservations(customer_name,customer_phone,customer_email,phone_country_code,phone_country_iso,confirmation_channel,reservation_date,reservation_time,guests,area_preference,notes,status,reservation_status,service_status,source,confirmed_at)
  values(p_booking->>'customer_name',p_booking->>'customer_phone',null,p_booking->>'phone_country_code',p_booking->>'phone_country_iso','whatsapp',(p_booking->>'reservation_date')::date,(p_booking->>'reservation_time')::time,(p_booking->>'guests')::integer,p_booking->>'area_preference',nullif(p_booking->>'notes',''),'confirmed','confirmed','not_arrived','website',now()) returning id into v_id;
  insert into public.reservation_receipts(token_hash,reservation_id,language) values(p_token_hash,v_id,p_language);
 end if;
 select jsonb_build_object('id',r.id,'customer_name',r.customer_name,'reservation_date',r.reservation_date,'reservation_time',r.reservation_time,'guests',r.guests,'status',r.reservation_status) into v_result from public.reservations r where r.id=v_id;
 return v_result;
end $$;
revoke all on function public.create_automatic_reservation(jsonb,text,text) from public, anon, authenticated;
grant execute on function public.create_automatic_reservation(jsonb,text,text) to service_role;

create or replace function public.claim_reservation_receipt_email(p_token_hash text,p_email text)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare v_receipt public.reservation_receipts%rowtype; v_booking jsonb;
begin
 select * into v_receipt from public.reservation_receipts where token_hash=p_token_hash for update;
 if not found or v_receipt.created_at < now()-interval '24 hours' then raise exception 'Receipt expired'; end if;
 if v_receipt.email_sent_at is not null then
  if v_receipt.email_to=p_email then return jsonb_build_object('already_sent',true); end if;
  raise exception 'Receipt already sent';
 end if;
 if v_receipt.email_attempts>=3 or v_receipt.email_claimed_at>now()-interval '2 minutes' then raise exception 'Try later'; end if;
 if v_receipt.email_to is not null and v_receipt.email_to<>p_email then raise exception 'Recipient already selected'; end if;
 update public.reservation_receipts set email_to=p_email,email_attempts=email_attempts+1,email_claimed_at=now() where token_hash=p_token_hash;
 select jsonb_build_object('customer_name',r.customer_name,'reservation_date',r.reservation_date,'reservation_time',r.reservation_time,'guests',r.guests,'status',r.reservation_status) into v_booking from public.reservations r where r.id=v_receipt.reservation_id;
 return jsonb_build_object('booking',v_booking,'language',v_receipt.language);
end $$;
revoke all on function public.claim_reservation_receipt_email(text,text) from public, anon, authenticated;
grant execute on function public.claim_reservation_receipt_email(text,text) to service_role;
