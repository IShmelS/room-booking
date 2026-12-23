import { expect, test } from 'vitest'
import type { Booking } from '../api/types'
import { booking, FUTURE, now, office, TODAY } from './fixtures'
import { defaultEnd, endOptions, startOptions, type Day } from './options'

const day = (bookings: Booking[] = [], editId?: string): Day => ({
  office,
  bookings,
  roomId: 'a',
  date: FUTURE,
  editId,
})

const reasons = (options: { time: string; unavailable?: string }[]) =>
  Object.fromEntries(options.map((o) => [o.time, o.unavailable]))

test('BR-1, BR-5: start options are each 30-minute start of the working hours', () => {
  const options = startOptions(day(), now)

  expect(options.map((o) => o.time)).toHaveLength(18)
  expect(options[0]).toEqual({ time: '09:00' })
  expect(options[17]).toEqual({ time: '17:30' })
})

test('BR-6, BR-8: start options mark past and occupied times; past wins', () => {
  const bookings = [
    booking('09:00', '09:30', { date: TODAY }),
    booking('11:00', '12:00', { date: TODAY }),
    booking('13:00', '14:00'), // another date
    booking('13:00', '14:00', { date: TODAY, roomId: 'b' }),
  ]

  const options = reasons(startOptions({ ...day(bookings), date: TODAY }, { date: TODAY, time: '10:00' }))

  expect(options).toMatchObject({
    '09:00': 'past',
    '09:30': 'past',
    '10:00': undefined,
    '10:30': undefined,
    '11:00': 'occupied',
    '11:30': 'occupied',
    '12:00': undefined,
    '13:00': undefined,
  })
})

test('BR-8: a future date has no past start, also before the time of now', () => {
  const options = startOptions(day(), { date: TODAY, time: '12:00' })

  expect(options.every((o) => !o.unavailable)).toBe(true)
})

test('BR-9: all start options of a past date are past', () => {
  const options = startOptions({ ...day(), date: '2026-12-22' }, now)

  expect(options.every((o) => o.unavailable === 'past')).toBe(true)
})

test('BR-7: the edited booking does not block itself', () => {
  const own = booking('10:00', '11:00')

  expect(reasons(startOptions(day([own], own.id), now))['10:30']).toBeUndefined()
  expect(endOptions(day([own], own.id), '10:00').every((o) => !o.unavailable)).toBe(true)
})

test('BR-3, BR-4, BR-6: end options are 30 minutes to 2 hours and mark an overlap', () => {
  expect(endOptions(day([booking('11:00', '12:00')]), '10:00')).toEqual([
    { time: '10:30' },
    { time: '11:00' },
    { time: '11:30', unavailable: 'occupied' },
    { time: '12:00', unavailable: 'occupied' },
  ])
})

test('BR-1: end options stop at the end of the working hours', () => {
  expect(endOptions(day(), '17:00')).toEqual([{ time: '17:30' }, { time: '18:00' }])
})

// Section 2.2
test.each([
  ['BR-4', 'new, 10:00, free', '10:00', [], undefined, '11:00'],
  ['BR-6', 'new, 10:30, free to 11:00', '10:30', [['11:00', '12:00']], undefined, '11:00'],
  ['BR-6', 'new, 10:00, free to 10:30', '10:00', [['10:30', '11:30']], undefined, '10:30'],
  ['BR-1', 'new, 17:30', '17:30', [], undefined, '18:00'],
  ['BR-4', '10:00-11:00 moves to 14:00', '14:00', [], ['10:00', '11:00'], '15:00'],
  ['BR-6', '10:00-12:00 moves to 14:00, next at 15:30', '14:00', [['15:30', '16:30']], ['10:00', '12:00'], '15:30'],
  ['BR-1', '10:00-12:00 moves to 17:00', '17:00', [], ['10:00', '12:00'], '18:00'],
  ['BR-6', 'start is occupied', '10:00', [['10:00', '11:00']], undefined, undefined],
] as const)('%s default interval: %s', (_br, _name, start, busy, previous, end) => {
  const bookings = busy.map(([s, e]) => booking(s, e))

  expect(defaultEnd(day(bookings), start, previous && { start: previous[0], end: previous[1] })).toBe(end)
})

test('BR-7 default interval: edit of 10:00-11:00, start changes to 10:30', () => {
  const own = booking('10:00', '11:00')

  expect(defaultEnd(day([own], own.id), '10:30', own)).toBe('11:30')
})
