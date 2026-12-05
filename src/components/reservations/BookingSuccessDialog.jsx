import React, { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useLanguage } from '../../i18n/LanguageContext.jsx'
import '../../styles/booking-success.css'

export default function BookingSuccessDialog({ booking, onClose }) {
  const { t } = useLanguage()
  const dialog = useRef(null)
  useEffect(() => {
    const previous = document.activeElement
    dialog.current.showModal()
    return () => { previous?.focus?.() }
  }, [])
  return createPortal(<dialog ref={dialog} className="booking-success-dialog" aria-labelledby="booking-success-title" onCancel={event => { event.preventDefault(); onClose() }}>
    <h2 id="booking-success-title">{t('bookingReceipt.title')}</h2>
    <p>{t('bookingReceipt.message')}</p>
    <dl>
      <dt>{t('locale.name')}</dt><dd>{booking.customer_name}</dd>
      <dt>{t('locale.date')}</dt><dd>{booking.reservation_date.split('-').reverse().join('/')}</dd>
      <dt>{t('locale.time')}</dt><dd>{booking.reservation_time.slice(0, 5)}</dd>
      <dt>{t('locale.people')}</dt><dd>{booking.guests}</dd>
    </dl>
    <div className="booking-success-actions">
      <button type="button" className="secondary-button" onClick={onClose}>{t('bookingReceipt.close')}</button>
    </div>
  </dialog>, document.body)
}
