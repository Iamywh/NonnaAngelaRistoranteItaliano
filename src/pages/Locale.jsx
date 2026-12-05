import React, { useEffect, useRef, useState } from 'react'
import { createAutomaticBooking, newBookingToken } from '../lib/automaticBooking.js'
import BookingSuccessDialog from '../components/reservations/BookingSuccessDialog.jsx'
import { useLanguage } from '../i18n/LanguageContext.jsx'
import { useBlockedReservationSlots } from '../hooks/useBlockedReservationSlots.js'
import { filterBlockedSlots } from '../lib/reservationSlotBlocks.js'
import { getTemporaryScheduleNotice, getReservationTimeSlots, getTodayDateValue, isBookableDate, getClosedDateMessage, getSpecialSchedule, isClosedReservationDate } from '../lib/scheduleExceptions.js'
import '../styles/reservation-form.css'


const PHONE_COUNTRIES = [
  { iso: 'ES', dial: '+34', name: 'España', flagCode: 'es' },
  { iso: 'IT', dial: '+39', name: 'Italia', flagCode: 'it' },
  { iso: 'FR', dial: '+33', name: 'Francia', flagCode: 'fr' },
  { iso: 'DE', dial: '+49', name: 'Alemania', flagCode: 'de' },
  { iso: 'GB', dial: '+44', name: 'Reino Unido', flagCode: 'gb' },
  { iso: 'PT', dial: '+351', name: 'Portugal', flagCode: 'pt' },
  { iso: 'IE', dial: '+353', name: 'Irlanda', flagCode: 'ie' },
  { iso: 'NL', dial: '+31', name: 'Países Bajos', flagCode: 'nl' },
  { iso: 'BE', dial: '+32', name: 'Bélgica', flagCode: 'be' },
  { iso: 'LU', dial: '+352', name: 'Luxemburgo', flagCode: 'lu' },
  { iso: 'CH', dial: '+41', name: 'Suiza', flagCode: 'ch' },
  { iso: 'AT', dial: '+43', name: 'Austria', flagCode: 'at' },
  { iso: 'DK', dial: '+45', name: 'Dinamarca', flagCode: 'dk' },
  { iso: 'SE', dial: '+46', name: 'Suecia', flagCode: 'se' },
  { iso: 'NO', dial: '+47', name: 'Noruega', flagCode: 'no' },
  { iso: 'FI', dial: '+358', name: 'Finlandia', flagCode: 'fi' },
  { iso: 'IS', dial: '+354', name: 'Islandia', flagCode: 'is' },
  { iso: 'PL', dial: '+48', name: 'Polonia', flagCode: 'pl' },
  { iso: 'CZ', dial: '+420', name: 'Chequia', flagCode: 'cz' },
  { iso: 'SK', dial: '+421', name: 'Eslovaquia', flagCode: 'sk' },
  { iso: 'HU', dial: '+36', name: 'Hungría', flagCode: 'hu' },
  { iso: 'RO', dial: '+40', name: 'Rumanía', flagCode: 'ro' },
  { iso: 'BG', dial: '+359', name: 'Bulgaria', flagCode: 'bg' },
  { iso: 'GR', dial: '+30', name: 'Grecia', flagCode: 'gr' },
  { iso: 'HR', dial: '+385', name: 'Croacia', flagCode: 'hr' },
  { iso: 'SI', dial: '+386', name: 'Eslovenia', flagCode: 'si' },
  { iso: 'EE', dial: '+372', name: 'Estonia', flagCode: 'ee' },
  { iso: 'LV', dial: '+371', name: 'Letonia', flagCode: 'lv' },
  { iso: 'LT', dial: '+370', name: 'Lituania', flagCode: 'lt' },
  { iso: 'MT', dial: '+356', name: 'Malta', flagCode: 'mt' },
  { iso: 'CY', dial: '+357', name: 'Chipre', flagCode: 'cy' },
  { iso: 'AD', dial: '+376', name: 'Andorra', flagCode: 'ad' },
  { iso: 'MC', dial: '+377', name: 'Mónaco', flagCode: 'mc' },
  { iso: 'SM', dial: '+378', name: 'San Marino', flagCode: 'sm' },
  { iso: 'UA', dial: '+380', name: 'Ucrania', flagCode: 'ua' },
  { iso: 'TR', dial: '+90', name: 'Turquía', flagCode: 'tr' },
  { iso: 'US', dial: '+1', name: 'Estados Unidos', flagCode: 'us' },
  { iso: 'CA', dial: '+1', name: 'Canadá', flagCode: 'ca' },
  { iso: 'MX', dial: '+52', name: 'México', flagCode: 'mx' },
  { iso: 'BR', dial: '+55', name: 'Brasil', flagCode: 'br' },
  { iso: 'AR', dial: '+54', name: 'Argentina', flagCode: 'ar' },
  { iso: 'CL', dial: '+56', name: 'Chile', flagCode: 'cl' },
  { iso: 'CO', dial: '+57', name: 'Colombia', flagCode: 'co' },
  { iso: 'PE', dial: '+51', name: 'Perú', flagCode: 'pe' },
  { iso: 'UY', dial: '+598', name: 'Uruguay', flagCode: 'uy' },
  { iso: 'VE', dial: '+58', name: 'Venezuela', flagCode: 've' },
  { iso: 'MA', dial: '+212', name: 'Marruecos', flagCode: 'ma' },
  { iso: 'ZA', dial: '+27', name: 'Sudáfrica', flagCode: 'za' },
  { iso: 'AU', dial: '+61', name: 'Australia', flagCode: 'au' },
  { iso: 'NZ', dial: '+64', name: 'Nueva Zelanda', flagCode: 'nz' },
  { iso: 'CN', dial: '+86', name: 'China', flagCode: 'cn' },
  { iso: 'JP', dial: '+81', name: 'Japón', flagCode: 'jp' },
  { iso: 'KR', dial: '+82', name: 'Corea del Sur', flagCode: 'kr' },
  { iso: 'IN', dial: '+91', name: 'India', flagCode: 'in' },
  { iso: 'AE', dial: '+971', name: 'Emiratos Árabes', flagCode: 'ae' },
  { iso: 'SA', dial: '+966', name: 'Arabia Saudí', flagCode: 'sa' },
  { iso: 'QA', dial: '+974', name: 'Catar', flagCode: 'qa' },
  { iso: 'IL', dial: '+972', name: 'Israel', flagCode: 'il' }
]

const MIN_GUESTS = 1
const MAX_GUESTS = 20

const initialReservation = {
  customer_name: '',
  phone_country_iso: 'ES',
  phone_country_code: '+34',
  customer_phone_number: '',
  customer_email: '',
  confirmation_channel: 'whatsapp',
  reservation_date: '',
  reservation_time: '',
  guests: 2,
  area_preference: 'indiferente',
  notes: '',
}

function clampGuests(value) {
  const numericValue = Number(value)
  if (Number.isNaN(numericValue)) return MIN_GUESTS
  return Math.min(Math.max(numericValue, MIN_GUESTS), MAX_GUESTS)
}

function getPhoneCountry(iso) {
  return PHONE_COUNTRIES.find((country) => country.iso === iso) || PHONE_COUNTRIES[0]
}

export default function Locale() {
  const { t, language } = useLanguage()
  const temporaryScheduleNotice = getTemporaryScheduleNotice(language)
  const [reservation, setReservation] = useState(initialReservation)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [message, setMessage] = useState(null)
  const [error, setError] = useState(null)
  const [savedBooking, setSavedBooking] = useState(null)
  const requestToken = useRef(null)
  const submitting = useRef(false)
  const { blockedTimes: blockedReservationTimes, isLoading: isLoadingBlockedSlots, error: blockedSlotsError } = useBlockedReservationSlots(reservation.reservation_date)
  const reservationTimeSlots = filterBlockedSlots(getReservationTimeSlots(reservation.reservation_date), blockedReservationTimes)
  const isReservationDateClosed = isClosedReservationDate(reservation.reservation_date)
  const specialReservationSchedule = getSpecialSchedule(reservation.reservation_date)
  const closedDateMessage = getClosedDateMessage(reservation.reservation_date, t)
  const validDate = isBookableDate(reservation.reservation_date)
  const selectedPhoneCountry = getPhoneCountry(reservation.phone_country_iso)
  useEffect(() => {
    if (!isLoadingBlockedSlots && reservation.reservation_time && !reservationTimeSlots.includes(reservation.reservation_time)) {
      setReservation(current => ({ ...current, reservation_time: '' }))
    }
  }, [reservation.reservation_date, reservation.reservation_time, blockedReservationTimes, isLoadingBlockedSlots])

  const handleChange = (event) => {
    const { name, value } = event.target

    setReservation((current) => {
      if (name === 'reservation_date') {
        const nextSlots = getReservationTimeSlots(value)
        return {
          ...current,
          reservation_date: value,
          reservation_time: nextSlots.includes(current.reservation_time) ? current.reservation_time : '',
        }
      }

      if (name === 'phone_country_iso') {
        const nextCountry = getPhoneCountry(value)
        return { ...current, phone_country_iso: nextCountry.iso, phone_country_code: nextCountry.dial }
      }

      return { ...current, [name]: name === 'guests' ? clampGuests(value) : value }
    })
  }

  const adjustGuests = (delta) => {
    setReservation((current) => ({ ...current, guests: clampGuests(Number(current.guests || 0) + delta) }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting.current) return
    submitting.current = true
    setIsSubmitting(true)
    setMessage(null)
    setError(null)

    if (!validDate || blockedSlotsError || isLoadingBlockedSlots) {
      setError(isReservationDateClosed ? closedDateMessage : t(blockedSlotsError ? 'locale.availabilityError' : 'locale.invalidDate'))
      submitting.current = false
      setIsSubmitting(false)
      return
    }

    if (isClosedReservationDate(reservation.reservation_date)) {
      setError(closedDateMessage)
      submitting.current = false
      setIsSubmitting(false)
      return
    }

    if (!reservation.customer_phone_number.trim()) {
      setError(t('locale.phoneRequired'))
      submitting.current = false
      setIsSubmitting(false)
      return
    }

    if (!reservationTimeSlots.includes(reservation.reservation_time)) {
      setError(t('locale.timeRequired'))
      submitting.current = false
      setIsSubmitting(false)
      return
    }

    const phoneNumber = reservation.customer_phone_number.trim()
    const fullPhone = `${selectedPhoneCountry.dial} ${phoneNumber}`

    const payload = {
      customer_name: reservation.customer_name.trim(),
      customer_phone: fullPhone,
      customer_email: reservation.customer_email.trim() || null,
      phone_country_code: selectedPhoneCountry.dial,
      phone_country_iso: selectedPhoneCountry.iso,
      confirmation_channel: reservation.confirmation_channel,
      reservation_date: reservation.reservation_date,
      reservation_time: reservation.reservation_time,
      guests: reservation.guests,
      area_preference: reservation.area_preference,
      notes: reservation.notes.trim() || null,
      reservation_status: 'pending',
      service_status: 'not_arrived',
      status: 'pending',
      source: 'website',
    }

    try {
      requestToken.current ||= newBookingToken()
      const saved = await createAutomaticBooking(payload, requestToken.current, language)
      setSavedBooking(saved)
      requestToken.current = null
      setMessage(t('locale.success'))
      setReservation(initialReservation)
    } catch {
      setError(t('locale.submitError'))
    } finally {
      submitting.current = false
      setIsSubmitting(false)
    }
  }

  return (
    <section className="content-page locale-page">
      {savedBooking && <BookingSuccessDialog booking={savedBooking} onClose={() => setSavedBooking(null)} />}
      <div className="locale-hero">
        <div className="locale-hero-copy">
          <p className="eyebrow">{t('locale.eyebrow')}</p>
          <h2>{t('locale.title')}</h2>
          <p>{t('locale.intro')}</p>
        </div>

        <blockquote className="locale-story-card">
          <p>{t('locale.story')}</p>
        </blockquote>
      </div>

      <div className="locale-experience-block">
        <div className="info-grid locale-info-grid">
          <article>
            <h3>{t('locale.serviceTitle')}</h3>
            <p>{t('locale.serviceText')}</p>
          </article>
          <article>
            <h3>{t('locale.kitchenTitle')}</h3>
            <p>{t('locale.kitchenText')}</p>
          </article>
          <article>
            <h3>{t('locale.experienceTitle')}</h3>
            <p>{t('locale.experienceText')}</p>
          </article>
        </div>
      </div>

      <section id="reservas" className="reservation-section">
        <div className="reservation-copy">
          <p className="eyebrow">{t('locale.reservationEyebrow')}</p>
          <h3>{t('locale.reservationTitle')}</h3>
          {temporaryScheduleNotice && <p className="schedule-exception-notice">{temporaryScheduleNotice}</p>}
          <p>{t('locale.reservationIntro')}</p>

          <ol className="reservation-process-list">
            <li>{t('locale.step1')}</li>
            <li>{t('locale.step2')}</li>
            <li>{t('locale.step3')}</li>
          </ol>
        </div>

        <form className="reservation-form" onSubmit={handleSubmit}>
          <div className="form-row">
            <label>
              {t('locale.name')}
              <input type="text" name="customer_name" value={reservation.customer_name} onChange={handleChange} required />
            </label>

            <label className="phone-field">
              {t('locale.phone')}
              <div className="phone-input-grid">
                <div className="phone-prefix-control">
                  <img
                    className="phone-country-flag"
                    src={`https://flagcdn.com/w40/${selectedPhoneCountry.flagCode}.png`}
                    alt={t('locale.flagAlt', { country: selectedPhoneCountry.name })}
                    loading="lazy"
                  />
                  <select name="phone_country_iso" value={reservation.phone_country_iso} onChange={handleChange} aria-label={t('locale.prefixLabel')}>
                    {PHONE_COUNTRIES.map((country) => (
                      <option key={country.iso} value={country.iso}>{country.name} {country.dial}</option>
                    ))}
                  </select>
                </div>
                <input type="tel" name="customer_phone_number" value={reservation.customer_phone_number} onChange={handleChange} placeholder={t('locale.number')} required />
              </div>
            </label>
          </div>

          <p className="form-helper strong">{t('locale.confirmationNotice')}</p>

          <div className="form-row">
            <label>
              {t('locale.date')}
              <input type="date" min={getTodayDateValue()} name="reservation_date" value={reservation.reservation_date} onChange={handleChange} required />
            </label>
            <label>
              {t('locale.time')}
              <select name="reservation_time" value={reservation.reservation_time} onChange={handleChange} disabled={!validDate || isLoadingBlockedSlots || Boolean(blockedSlotsError)} required>
                <option value="">
                  {!reservation.reservation_date ? t('common.selectFirstDate') : isReservationDateClosed ? (specialReservationSchedule?.type === 'closed' ? t('common.closed') : t('common.closedSundayMonday')) : isLoadingBlockedSlots ? t('common.loading') : t('common.selectTime')}
                </option>
                {reservationTimeSlots.map((time) => <option key={time} value={time}>{time}</option>)}
              </select>
            </label>
          </div>

          {blockedSlotsError && <p className="form-message error" role="alert">{t('locale.availabilityError')}</p>}
          {isReservationDateClosed && <p className="form-message error">{closedDateMessage}</p>}

          <div className="form-row">
            <label>
              {t('locale.people')}
              <div className="guest-stepper">
                <button type="button" onClick={() => adjustGuests(-1)} disabled={reservation.guests <= MIN_GUESTS}>−</button>
                <input type="number" name="guests" min={MIN_GUESTS} max={MAX_GUESTS} value={reservation.guests} onChange={handleChange} required />
                <button type="button" onClick={() => adjustGuests(1)} disabled={reservation.guests >= MAX_GUESTS}>+</button>
              </div>
            </label>

            <label>
              {t('locale.preferredArea')}
              <select name="area_preference" value={reservation.area_preference} onChange={handleChange}>
                <option value="indiferente">{t('locale.indifferent')}</option>
                <option value="terrazza">{t('locale.terrace')}</option>
                <option value="sala">{t('locale.diningRoom')}</option>
                <option value="coworking">{t('locale.coworking')}</option>
              </select>
            </label>
          </div>

          <label>
            {t('locale.notes')}
            <textarea name="notes" value={reservation.notes} onChange={handleChange} rows="4" placeholder={t('locale.notesPlaceholder')} />
          </label>

          <button className="primary-button" type="submit" disabled={!validDate || Boolean(blockedSlotsError) || isSubmitting || isLoadingBlockedSlots || isReservationDateClosed}>
            {isSubmitting ? t('common.sending') : t('locale.submit')}
          </button>

          {message && <p className="form-message success">{message}</p>}
          {error && <p className="form-message error">{error}</p>}
        </form>
      </section>

      <section className="reviews-section">
        <div>
          <p className="eyebrow">{t('locale.reviewsEyebrow')}</p>
          <h3>{t('locale.reviewsTitle')}</h3>
          <p>{t('locale.reviewsText')}</p>
        </div>

        <a className="primary-button review-button" href="https://g.page/r/CQb-RYyd7PNAEBM/review" target="_blank" rel="noreferrer">
          {t('locale.reviewsButton')}
        </a>
      </section>
    </section>
  )
}
