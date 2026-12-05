import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
const sql=readFileSync(new URL('../supabase/migrations/20261205111705_automatic_reservation_receipts.sql',import.meta.url),'utf8')
test('automatic bookings are atomic, idempotent, private, respect manual blocks, and have no cover ceiling',async()=>{
 const db=new PGlite()
 try {
  await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
  create table public.reservations(id uuid primary key default gen_random_uuid(),created_at timestamptz default now(),customer_name text,customer_phone text,customer_email text,phone_country_code text,phone_country_iso text,confirmation_channel text,reservation_date date,reservation_time time,guests integer,area_preference text,notes text,status text,reservation_status text,service_status text,source text,confirmed_at timestamptz);
  create table public.reservation_slot_blocks(reservation_date date,reservation_time text);
  grant select,insert,update on public.reservations to service_role; grant select on public.reservation_slot_blocks to service_role;`)
  await db.exec(sql)
  const b={customer_name:'Synthetic',customer_phone:'00000000',reservation_date:'2027-02-02',reservation_time:'13:00',guests:20}
  await db.exec('set role anon')
  await assert.rejects(db.query('select public.create_automatic_reservation($1,$2,$3)',[b,'a'.repeat(64),'it']),/permission denied/)
  await assert.rejects(db.query('select * from public.reservation_receipts'),/permission denied/)
  await db.exec('set role service_role')
  const create=(booking,token)=>db.query('select public.create_automatic_reservation($1,$2,$3) as result',[booking,token.repeat(64),'it'])
  const first=(await create(b,'a')).rows[0].result
  assert.equal(first.status,'confirmed')
  assert.equal((await create(b,'a')).rows[0].result.id,first.id)
  for(const key of ['b','c','d']) await create({...b,customer_phone:'0000000'+key},key)
  assert.equal((await db.query('select sum(guests)::integer total from reservations')).rows[0].total,80)
  await db.exec("reset role;insert into reservation_slot_blocks values ('2027-02-02','13:15');set role service_role")
  await assert.rejects(create({...b,reservation_time:'13:15'},'e'),/Slot blocked/)
  assert.equal((await db.query('select count(*)::integer n from reservation_receipts')).rows[0].n,4)
  const claim=(email)=>db.query('select public.claim_reservation_receipt_email($1,$2) as result',['a'.repeat(64),email])
  const receipt=(await claim('test@example.com')).rows[0].result
  assert.equal(receipt.booking.status,'confirmed');assert.equal(receipt.language,'it')
  await assert.rejects(claim('test@example.com'),/Try later/)
  await db.query("update reservation_receipts set email_claimed_at=now()-interval '3 minutes' where token_hash=$1",['a'.repeat(64)])
  await assert.rejects(claim('other@example.com'),/Recipient already selected/)
  await db.query('update reservation_receipts set email_sent_at=now() where token_hash=$1',['a'.repeat(64)])
  assert.equal((await claim('test@example.com')).rows[0].result.already_sent,true)
  assert.equal((await db.query('select count(*)::integer n from reservations')).rows[0].n,4)
 } finally {await db.close()}
})
