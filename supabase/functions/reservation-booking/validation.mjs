// schedule.js is copied from src/lib/scheduleExceptions.js at deploy; tested for parity.
import { getReservationTimeSlots } from './schedule.js'
export function validateBooking(input, today) {
  const b = input || {}
  const name = String(b.customer_name || '').trim()
  const phone = String(b.customer_phone || '').trim()
  const guests = Number(b.guests)
  if (!name || name.length > 150 || phone.length > 40 || phone.replace(/\D/g,'').length < 6 || !/^[+\d\s()\-]+$/.test(phone)) throw new Error('Invalid contact')
  if (!Number.isInteger(guests) || guests < 1 || guests > 20) throw new Error('Invalid guests')
  if (!getReservationTimeSlots(b.reservation_date, today).includes(b.reservation_time)) throw new Error('Invalid slot')
  if (String(b.notes || '').length > 2000) throw new Error('Notes too long')
  return { customer_name: name, customer_phone: phone, guests,
    reservation_date: b.reservation_date, reservation_time: b.reservation_time,
    phone_country_code: /^\+\d{1,4}$/.test(b.phone_country_code) ? b.phone_country_code : '+34',
    phone_country_iso: /^[A-Z]{2}$/.test(b.phone_country_iso) ? b.phone_country_iso : 'ES',
    area_preference: ['indiferente','terrazza','sala','coworking'].includes(b.area_preference) ? b.area_preference : 'indiferente',
    notes: String(b.notes || '').trim() }
}
export function validEmail(value) { return typeof value === 'string' && value.length <= 254 && /^[^\s@<>\r\n]+@[^\s@<>\r\n]+\.[^\s@<>\r\n]+$/.test(value) }
export function receiptText(b, language) {
 const words = {
  es: ['Detalles de tu reserva','Nombre','Fecha','Hora','Personas','Estado','Para cambios o cancelaciones, contacta con nosotros:'],
  it: ['Dettagli della tua prenotazione','Nome','Data','Ora','Persone','Stato','Per modifiche o cancellazioni, contattaci:'],
  en: ['Your booking details','Name','Date','Time','Guests','Status','For changes or cancellations, contact us:'],
  fr: ['Détails de votre réservation','Nom','Date','Heure','Personnes','État','Pour modifier ou annuler, contactez-nous :']
 }[language] || ['Detalles de tu reserva','Nombre','Fecha','Hora','Personas','Estado','Para cambios o cancelaciones, contacta con nosotros:']
 const statuses={es:{confirmed:'Confirmada',cancelled:'Cancelada',rejected:'Rechazada',pending:'Pendiente'},it:{confirmed:'Confermata',cancelled:'Cancellata',rejected:'Rifiutata',pending:'In attesa'},en:{confirmed:'Confirmed',cancelled:'Cancelled',rejected:'Rejected',pending:'Pending'},fr:{confirmed:'Confirmée',cancelled:'Annulée',rejected:'Refusée',pending:'En attente'}}
 return { subject: `Nonna Angela · ${words[0]}`, text: `${words[0]}\n\n${words[1]}: ${b.customer_name}\n${words[2]}: ${b.reservation_date.split('-').reverse().join('/')}\n${words[3]}: ${b.reservation_time.slice(0,5)} (Canarias)\n${words[4]}: ${b.guests}\n${words[5]}: ${(statuses[language] || statuses.es)[b.status] || b.status}\n\nNonna Angela Ristorante Italiano\nCalle Méndez Núñez 20, Santa Cruz de Tenerife\n\n${words[6]}\n+34 697 47 76 19\nnonnaangelatenerife@gmail.com` }
}
