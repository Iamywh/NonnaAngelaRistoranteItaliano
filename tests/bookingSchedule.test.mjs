import test from 'node:test'
import assert from 'node:assert/strict'
import { getDayFromDateValue, getReservationTimeSlots, getTodayDateValue, getTemporaryScheduleNotice, isBookableDate } from '../src/lib/scheduleExceptions.js'
const today = '2026-11-14'
test('booking calendar rejects malformed, rolled-over, past and closed dates', () => {
  for (const date of ['', '2026-02-30', '2026-13-01', '2026-1-01', 'junk']) {
    assert.equal(getDayFromDateValue(date), null)
    assert.deepEqual(getReservationTimeSlots(date, today), [])
  }
  for (const date of ['2026-11-13', '2026-11-17', '2026-11-18', '2026-12-25', '2027-01-01']) assert.equal(isBookableDate(date, today), false)
  assert.equal(getDayFromDateValue('2028-02-29'), 2)
})
test('normal and holiday slots follow the same calendar', () => {
  assert.equal(getReservationTimeSlots('2026-11-14', today).at(-1), '22:45')
  assert.equal(getReservationTimeSlots('2026-11-15', today).at(-1), '22:30')
  for (const date of ['2026-12-24', '2026-12-31', '2027-01-06']) {
    const slots = getReservationTimeSlots(date, today)
    assert.equal(slots[0], '13:00'); assert.equal(slots.at(-1), '16:45')
    assert.equal(slots.includes('19:30'), false)
  }
  assert.equal(getTodayDateValue(new Date('2026-07-01T23:30:00Z')), '2026-07-02')
  assert.equal(getTodayDateValue(new Date('2026-12-01T23:30:00Z')), '2026-12-01')
})

test('new weekly closures start on November 22 without changing earlier dates', () => {
  assert.ok(getReservationTimeSlots('2026-11-15', today).includes('19:30'))
  assert.ok(getReservationTimeSlots('2026-11-16', today).includes('19:30'))
  assert.deepEqual(getReservationTimeSlots('2026-11-22', today),
    ['12:30','12:45','13:00','13:15','13:30','13:45','14:00','14:15','14:30','14:45','15:00','15:15'])
  for (const date of ['2026-11-23','2026-11-30','2027-01-11'])
    assert.deepEqual(getReservationTimeSlots(date, today), [])
  for (const date of ['2026-11-24','2026-11-25']) {
    assert.ok(getReservationTimeSlots(date, today).includes('12:30'))
    assert.ok(getReservationTimeSlots(date, today).includes('19:30'))
  }
  assert.equal(getReservationTimeSlots('2027-02-14', today).at(-1), '15:15')
})

test('December 6–9 overrides preserve split services and expire by date', () => {
  for (const date of ['2026-12-06', '2026-12-07']) {
    const slots=getReservationTimeSlots(date, '2026-12-04')
    assert.equal(slots.length,25)
    assert.ok(slots.includes('12:30'))
    assert.ok(slots.includes('19:30'))
    assert.equal(slots.at(-1),'22:30')
    assert.ok(!slots.includes('17:00'))
  }
  assert.equal(getReservationTimeSlots('2026-12-08','2026-12-04').at(-1),'15:15')
  assert.deepEqual(getReservationTimeSlots('2026-12-09','2026-12-04'),[])
  assert.equal(getReservationTimeSlots('2026-12-10','2026-12-04').at(-1),'22:30')
  assert.equal(getReservationTimeSlots('2026-12-13','2026-12-04').at(-1),'15:15')
  assert.deepEqual(getReservationTimeSlots('2026-12-14','2026-12-04'),[])
  assert.equal(getReservationTimeSlots('2026-12-24','2026-12-04').at(-1),'16:45')
})

test('Christmas and Reyes dates keep Sundays and standard Tuesdays unchanged', () => {
  for (const date of ['2026-12-21','2026-12-28','2027-01-04','2027-01-05']) {
    const slots=getReservationTimeSlots(date,today)
    assert.equal(slots[0], '12:30')
    assert.ok(slots.includes('19:30'))
    assert.equal(slots.at(-1),'22:30')
  }
  for (const date of ['2026-12-20','2026-12-27','2027-01-03','2027-01-10'])
    assert.equal(getReservationTimeSlots(date,today).at(-1),'15:15')
  for (const date of ['2026-12-25','2027-01-01','2027-01-07','2027-01-11'])
    assert.deepEqual(getReservationTimeSlots(date,today),[])
  for (const lang of ['es','en','it','fr']) {
    assert.match(getTemporaryScheduleNotice(lang,'2026-12-17'),/17:00/)
    assert.equal(getTemporaryScheduleNotice(lang,'2027-01-08'),'')
  }
})
