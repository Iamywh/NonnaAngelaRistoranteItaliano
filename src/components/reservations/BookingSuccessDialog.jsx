import React, { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLanguage } from '../../i18n/LanguageContext.jsx'
import { sendBookingDetails } from '../../lib/automaticBooking.js'
import '../../styles/booking-success.css'

export default function BookingSuccessDialog({ booking, onClose }) {
  const { t } = useLanguage()
  const dialog = useRef(null)
  const [showEmail, setShowEmail] = useState(false)
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('')
  const sending = useRef(false)
  useEffect(() => {
    const previous = document.activeElement
    dialog.current.showModal()
    return () => { previous?.focus?.() }
  }, [])
  async function send(event) {
    event.preventDefault()
    if (sending.current) return
    sending.current = true
    setStatus('sending')
    try { await sendBookingDetails(booking.token, email.trim()); setStatus('sent') }
    catch { setStatus('error') }
    finally { sending.current = false }
  }
  return createPortal(<dialog ref={dialog} className="booking-success-dialog" aria-labelledby="booking-success-title" onCancel={event => { event.preventDefault(); if (!sending.current) onClose() }}>
    <h2 id="booking-success-title">{t('bookingReceipt.title')}</h2>
    <p>{t('bookingReceipt.message')}</p>
    <dl>
      <dt>{t('locale.name')}</dt><dd>{booking.customer_name}</dd>
      <dt>{t('locale.date')}</dt><dd>{booking.reservation_date.split('-').reverse().join('/')}</dd>
      <dt>{t('locale.time')}</dt><dd>{booking.reservation_time.slice(0, 5)}</dd>
      <dt>{t('locale.people')}</dt><dd>{booking.guests}</dd>
    </dl>
    {showEmail && status !== 'sent' && <form onSubmit={send}>
      <label>{t('locale.email')}<input autoFocus type="email" required maxLength={254} value={email} onChange={event => setEmail(event.target.value)} disabled={status === 'sending'} /></label>
      <p>{t('bookingReceipt.emailHelp')}</p>
      <button className="primary-button" disabled={status === 'sending'}>{status === 'sending' ? t('common.sending') : t('bookingReceipt.send')}</button>
    </form>}
    {status === 'sent' && <p role="status">{t('bookingReceipt.sent')}</p>}
    {status === 'error' && <p role="alert">{t('bookingReceipt.error')}</p>}
    <div className="booking-success-actions">
      <button type="button" className="secondary-button" disabled={status === 'sending'} onClick={onClose}>{t('bookingReceipt.close')}</button>
      {!showEmail && <button type="button" className="primary-button" onClick={() => setShowEmail(true)}>{t('bookingReceipt.send')}</button>}
    </div>
  </dialog>, document.body)
}
