import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { validateBooking, validEmail, receiptText } from '../supabase/functions/reservation-booking/validation.mjs'
const base={customer_name:'Synthetic',customer_phone:'+34 000000000',guests:2,reservation_date:'2026-12-07',reservation_time:'19:30',area_preference:'sala'}
test('server and client calendar use exactly the same rules',()=>{
 assert.equal(readFileSync(new URL('../src/lib/scheduleExceptions.js',import.meta.url),'utf8'),readFileSync(new URL('../supabase/functions/reservation-booking/schedule.js',import.meta.url),'utf8'))
})
test('automatic bookings honor exceptional closures and time slots',()=>{
 for(const [date,time,allowed] of [['2026-12-06','19:30',true],['2026-12-07','19:30',true],['2026-12-08','13:00',true],['2026-12-08','19:30',false],['2026-12-09','13:00',false],['2026-12-14','13:00',false],['2026-12-24','16:45',true],['2026-12-24','17:00',false],['2026-12-21','19:30',true],['2027-01-06','16:45',true],['2027-01-06','19:30',false],['2027-01-07','13:00',false],['2026-12-25','13:00',false]]) {
  const run=()=>validateBooking({...base,reservation_date:date,reservation_time:time},'2026-12-05')
  if(allowed) assert.equal(run().reservation_date,date);else assert.throws(run)
 }
 assert.throws(()=>validateBooking({...base,reservation_time:'17:00'},'2026-12-05'))
 assert.throws(()=>validateBooking(base,'2026-12-08'))
})
test('booking accepts 20 guests independently of any total capacity; discards staff fields',()=>{
 const clean=validateBooking({...base,guests:20,status:'cancelled',internal_notes:'forged',assigned_tables:['1']},'2026-12-05')
 assert.equal(clean.guests,20);assert.equal(clean.status,undefined);assert.equal(clean.internal_notes,undefined)
 for(const guests of [0,21,1.5,NaN]) assert.throws(()=>validateBooking({...base,guests},'2026-12-05'))
})
test('email validation rejects header injection and receipt shows current status',()=>{
 assert.equal(validEmail('client@example.com'),true)
 for(const value of ['x@y','x@y.com\r\nBcc: other@example.com','a@example.com,b@example.com',null]) assert.equal(validEmail(value),false)
 for(const language of ['it','es','en','fr']) {
  const mail=receiptText({...base,status:'cancelled'},language)
  assert.ok(mail.text.includes('07/12/2026'));assert.ok(mail.text.includes('19:30'))
 }
})
