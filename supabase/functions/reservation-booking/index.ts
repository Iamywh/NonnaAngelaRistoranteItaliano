import { createClient } from 'npm:@supabase/supabase-js@2.106.0'
import nodemailer from 'npm:nodemailer@10.6.3'
import { validateBooking, validEmail, receiptText } from './validation.mjs'
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' }
const json = (body: unknown, status=200) => new Response(JSON.stringify(body), {status, headers: {...cors,'Content-Type':'application/json','Cache-Control':'no-store'}})
const from = 'nonnaangelatenerife@gmail.com'
Deno.serve(async req => {
 if(req.method==='OPTIONS') return new Response('ok',{headers:cors})
 if(req.method!=='POST') return json({error:'Method not allowed'},405)
 try {
  const raw=await req.text()
  if(raw.length>10000) return json({error:'Request too large'},413)
  const body=JSON.parse(raw)
  if(typeof body.token!=='string' || !/^[0-9a-f]{64}$/.test(body.token)) return json({error:'Invalid request'},400)
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(body.token))),n=>n.toString(16).padStart(2,'0')).join('')
  const url=Deno.env.get('SUPABASE_URL')!
  const key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const db=createClient(url,key,{auth:{persistSession:false}})
  if(body.action==='create') {
   const booking=validateBooking(body.reservation)
   const language=['es','en','it','fr'].includes(body.language)?body.language:'es'
   const {data,error}=await db.rpc('create_automatic_reservation',{p_booking:booking,p_token_hash:hash,p_language:language})
   if(error) return json({error:'Booking unavailable'},409)
   // Claim once across retries. The existing bot, chat, formatting and Manager link stay in place.
   const claim=await db.from('reservation_receipts').update({telegram_claimed_at:new Date().toISOString()}).eq('token_hash',hash).is('telegram_claimed_at',null).select('reservation_id')
   if(claim.data?.length) {
    try {
     const response=await fetch(`${url}/functions/v1/reservation-telegram-notify`,{method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json',origin:'https://nonnaangelaristorante.netlify.app'},body:JSON.stringify({reservation:{...booking,customer_email:null,confirmation_channel:'whatsapp',status:'confirmed',reservation_status:'confirmed'}}),signal:AbortSignal.timeout(10000)})
     const result=await response.json()
     if(!response.ok || !result.sent) console.error('Booking Telegram notification failed')
    } catch { console.error('Booking Telegram notification unavailable') }
   }
   return json({reservation:data})
  }
  if(body.action==='email') {
   // Email is intentionally paused until Gmail is configured and delivery tested.
   return json({error:'Email temporarily unavailable'},503)
   /* Future email delivery implementation:

   const email=typeof body.email==='string'?body.email.trim().toLowerCase():''
   if(!validEmail(email)) return json({error:'Invalid email'},400)
   const password=Deno.env.get('RESERVATION_GMAIL_APP_PASSWORD')?.replace(/\s/g, '')
   if(!password) return json({error:'Email temporarily unavailable'},503)
   const {data,error}=await db.rpc('claim_reservation_receipt_email',{p_token_hash:hash,p_email:email})
   if(error) return json({error:'Receipt unavailable; retry later'},409)
   if(data.already_sent) return json({sent:true})
   const mail=receiptText(data.booking,data.language)
   const smtp=nodemailer.createTransport({host:'smtp.gmail.com',port:465,secure:true,auth:{user:from,pass:password},connectionTimeout:10000,socketTimeout:20000})
   try {
    await smtp.sendMail({from:{name:'Nonna Angela Ristorante Italiano',address:from},to:email,...mail,disableFileAccess:true,disableUrlAccess:true})
    const saved=await db.from('reservation_receipts').update({email_sent_at:new Date().toISOString()}).eq('token_hash',hash)
    if(saved.error) console.error('Receipt delivery state could not be saved')
    return json({sent:true})
   } catch { return json({error:'Email not sent; booking remains saved'},502) }
   finally { smtp.close() }
   */
  }
  return json({error:'Invalid action'},400)
 } catch { return json({error:'Invalid or unavailable request'},400) }
})
