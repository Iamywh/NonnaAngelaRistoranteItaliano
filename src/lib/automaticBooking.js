import { publicSupabase } from './supabaseClient.js'

// Keep the same request token through retries; never put it in a URL or analytics.
export function newBookingToken() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), n => n.toString(16).padStart(2, '0')).join('')
}
export async function createAutomaticBooking(reservation, token, language) {
  const { data, error } = await publicSupabase.functions.invoke('reservation-booking', {
    body: { action: 'create', reservation, token, language }
  })
  if (error || !data?.reservation) throw new Error('Booking could not be saved')
  return { ...data.reservation, token }
}
export async function sendBookingDetails(token, email) {
  const { data, error } = await publicSupabase.functions.invoke('reservation-booking', {
    body: { action: 'email', token, email }
  })
  if (error || !data?.sent) throw new Error('Email could not be sent')
}
