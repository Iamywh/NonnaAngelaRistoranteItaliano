export const WEEKLY_SCHEDULE_EFFECTIVE_FROM = '2026-11-22'
export const NORMAL_CLOSED_RESERVATION_DAYS = [1]
const PREVIOUS_CLOSED_RESERVATION_DAYS = [2, 3]

// Date-specific services override weekly closures without creating a continuous service.
export const DATED_SERVICE_OVERRIDES = {
  "2026-12-06": {
    "lunch": true,
    "dinner": true
  },
  "2026-12-07": {
    "lunch": true,
    "dinner": true
  },
  "2026-12-08": {
    "lunch": true,
    "dinner": false
  },
  "2026-12-09": {
    "lunch": false,
    "dinner": false
  }
}

const DECEMBER_SCHEDULE_NOTICE = {
  "es": "Horario excepcional · 6–9 diciembre 2026: domingo 6 y lunes 7, 12:30–15:30 y 19:30–22:45; martes 8, solo almuerzo 12:30–15:30; miércoles 9, cerrado. Desde el jueves 10 vuelve el horario habitual.",
  "en": "Special hours · 6–9 December 2026: Sunday 6 and Monday 7, 12:30–15:30 and 19:30–22:45; Tuesday 8, lunch only 12:30–15:30; Wednesday 9, closed. Normal hours resume Thursday 10.",
  "it": "Orari eccezionali · 6–9 dicembre 2026: domenica 6 e lunedì 7, 12:30–15:30 e 19:30–22:45; martedì 8, solo pranzo 12:30–15:30; mercoledì 9, chiuso. Da giovedì 10 tornano gli orari abituali.",
  "fr": "Horaires exceptionnels · 6–9 décembre 2026 : dimanche 6 et lundi 7, 12:30–15:30 et 19:30–22:45 ; mardi 8, déjeuner uniquement 12:30–15:30 ; mercredi 9, fermé. Reprise des horaires habituels jeudi 10."
}
export function getTemporaryScheduleNotice(language = 'es', today = getTodayDateValue()) {
  return today >= '2026-12-04' && today <= '2026-12-09'
    ? DECEMBER_SCHEDULE_NOTICE[language] || DECEMBER_SCHEDULE_NOTICE.es : ''
}

export const SPECIAL_RESERVATION_DATES = {
  '2026-12-24': {
    isClosed: false,
    label: 'Nochebuena',
    opens: '13:00',
    closes: '18:00',
    firstReservation: '13:00',
    lastReservation: '17:45',
  },
  '2026-12-25': {
    isClosed: true,
    label: 'Navidad',
  },
  '2026-12-31': {
    isClosed: false,
    label: 'Nochevieja',
    opens: '13:00',
    closes: '18:00',
    firstReservation: '13:00',
    lastReservation: '17:45',
  },
  '2027-01-01': {
    isClosed: true,
    label: 'Año Nuevo',
  },
}

export function getDayFromDateValue(dateValue) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateValue || '')) return null
  const [year, month, day] = dateValue.split('-').map(Number)
  const date = new Date(`${dateValue}T12:00:00Z`)
  if (!Number.isFinite(date.getTime()) || date.getUTCFullYear() !== year ||
      date.getUTCMonth() + 1 !== month || date.getUTCDate() !== day) return null
  return date.getUTCDay()
}

export function getSpecialReservationDate(dateValue) {
  if (!dateValue) return null

  return SPECIAL_RESERVATION_DATES[String(dateValue)] || null
}

export function getSpecialSchedule(dateValue) {
  const specialDate = getSpecialReservationDate(dateValue)
  if (!specialDate) return null

  return specialDate.isClosed
    ? { ...specialDate, type: 'closed' }
    : { ...specialDate, type: 'special_open' }
}

export function isClosedReservationDate(dateValue) {
  if (!dateValue) return false

  const services = DATED_SERVICE_OVERRIDES[dateValue]
  if (services) return !services.lunch && !services.dinner

  const specialDate = getSpecialReservationDate(dateValue)
  if (specialDate) return specialDate.isClosed

  const day = getDayFromDateValue(dateValue)
  return day !== null && (dateValue >= WEEKLY_SCHEDULE_EFFECTIVE_FROM
    ? NORMAL_CLOSED_RESERVATION_DAYS : PREVIOUS_CLOSED_RESERVATION_DAYS).includes(day)
}

export function isDinnerClosed(dateValue) {
  if (DATED_SERVICE_OVERRIDES[dateValue]) return !DATED_SERVICE_OVERRIDES[dateValue].dinner
  if (getSpecialSchedule(dateValue)) return isClosedReservationDate(dateValue)
  return isClosedReservationDate(dateValue) ||
    (dateValue >= WEEKLY_SCHEDULE_EFFECTIVE_FROM && getDayFromDateValue(dateValue) === 0)
}

export function getTodayDateValue(now = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Atlantic/Canary', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(now).map(p => [p.type, p.value]))
  return `${parts.year}-${parts.month}-${parts.day}`
}

export function isBookableDate(date, today = getTodayDateValue()) {
  return getDayFromDateValue(date) !== null && date >= today && !isClosedReservationDate(date)
}

function buildTimeSlots(first, last) {
  const minutes = time => time.split(':').reduce((h, m) => Number(h) * 60 + Number(m))
  const slots = []
  for (let t = minutes(first); t <= minutes(last); t += 15) {
    slots.push(`${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`)
  }
  return slots
}

export function getReservationTimeSlots(dateValue, today = getTodayDateValue()) {
  if (!isBookableDate(dateValue, today)) return []
  const special = getSpecialSchedule(dateValue)
  if (special) return buildTimeSlots(special.firstReservation, special.lastReservation)
  const day = getDayFromDateValue(dateValue)
  return [...buildTimeSlots('12:30', '15:15'), ...(isDinnerClosed(dateValue) ? [] : buildTimeSlots('19:30', [5, 6].includes(day) ? '22:45' : '22:30'))]
}

export function getClosedDateMessage(dateValue, t) {
  return t((getSpecialSchedule(dateValue)?.type === 'closed' || (DATED_SERVICE_OVERRIDES[dateValue] && isClosedReservationDate(dateValue))) ? 'locale.closedSpecialDate' : 'locale.closedDay')
}
