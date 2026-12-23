import { expect, test } from 'vitest'
import { booking, office, TODAY } from './fixtures'
import { bookingState, officeNow } from './time'

test('time zone: at 23:00 UTC on 23 December, the office in UTC+4 is on 24 December', () => {
  expect(officeNow(new Date('2026-12-23T23:00:00Z'), office)).toEqual({ date: '2026-12-24', time: '03:00' })
})

test('time zone: a daylight saving gap of the browser zone does not move the office time', () => {
  const browserZone = process.env.TZ
  process.env.TZ = 'Europe/Berlin' // 02:00 on 29 March 2026 does not exist there
  try {
    expect(officeNow(new Date('2026-03-28T22:00:00Z'), office)).toEqual({ date: '2026-03-29', time: '02:00' })
  } finally {
    if (browserZone === undefined) delete process.env.TZ
    else process.env.TZ = browserZone
  }
})

test.each([
  ['BR-10', '09:59', 'upcoming'],
  ['BR-10', '10:00', 'ongoing'],
  ['BR-10', '10:30', 'ongoing'],
  ['BR-10', '11:00', 'finished'],
])('%s: booking today 10:00-11:00, now %s is %s', (_br, time, state) => {
  expect(bookingState(booking('10:00', '11:00', { date: TODAY }), { date: TODAY, time })).toBe(state)
})

test.each([
  ['BR-10', '2026-12-22', 'finished'],
  ['BR-10', '2026-12-24', 'upcoming'],
])('%s: booking on %s, seen on 23 December, is %s', (_br, date, state) => {
  expect(bookingState(booking('10:00', '11:00', { date }), { date: TODAY, time: '10:00' })).toBe(state)
})
