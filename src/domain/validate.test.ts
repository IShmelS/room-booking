import { expect, test } from 'vitest'
import type { Booking, CreateBookingBody } from '../api/types'
import { booking, candidate, FUTURE, now, office, TODAY } from './fixtures'
import { bookingState, type Now } from './time'
import { validateBooking } from './validate'

type Case = [
  br: string,
  name: string,
  input: CreateBookingBody,
  extra?: { bookings?: Booking[]; now?: Now; editId?: string },
]

const at = (time: string): Now => ({ date: TODAY, time })
const today = (start: string, end: string) => candidate(start, end, { date: TODAY })
const busy = (start: string, end: string) => ({ bookings: [booking(start, end)] })
const own = booking('10:00', '11:00')
const edit = { bookings: [own], editId: own.id }

const valid: Case[] = [
  ['BR-1', '09:00-09:30', candidate('09:00', '09:30')],
  ['BR-1', '17:30-18:00', candidate('17:30', '18:00')],
  ['BR-3', '10:00-10:30', candidate('10:00', '10:30')],
  ['BR-4', '10:00-12:00', candidate('10:00', '12:00')],
  ['BR-6', '09:00-10:00 before 10:00-11:00', candidate('09:00', '10:00'), busy('10:00', '11:00')],
  ['BR-6', '11:00-12:00 after 10:00-11:00', candidate('11:00', '12:00'), busy('10:00', '11:00')],
  ['BR-6', 'same time in another room', candidate('10:00', '11:00', { roomId: 'b' }), busy('10:00', '11:00')],
  ['BR-6', 'same time on another date', candidate('10:00', '11:00', { date: '2026-12-25' }), busy('10:00', '11:00')],
  ['BR-7', 'edit moves over itself', candidate('10:30', '11:30'), edit],
  ['BR-7', 'edit of the title only', candidate('10:00', '11:00', { title: 'New title' }), edit],
  ['BR-8', 'start 10:00, now 10:00', today('10:00', '11:00'), { now: at('10:00') }],
  ['BR-8', 'future date, start earlier than the time of now', candidate('10:00', '11:00'), { now: at('12:00') }],
  ['BR-11', 'edit moves to a free room', candidate('10:00', '11:00', { roomId: 'b' }), edit],
  ['BR-12', 'future Saturday', candidate('10:00', '11:00', { date: '2026-12-26' })],
  ['BR-12', 'future Sunday', candidate('10:00', '11:00', { date: '2026-12-27' })],
  ['BR-12', 'far future date', candidate('10:00', '11:00', { date: '2099-01-01' })],
  ['BR-13', '100 characters', candidate('10:00', '11:00', { title: 'x'.repeat(100) })],
  ['BR-14', 'equal title', candidate('12:00', '13:00'), busy('10:00', '11:00')],
]

test.each(valid)('%s valid: %s', (_br, _name, input, extra = {}) => {
  const result = validateBooking(input, office, extra.bookings ?? [], extra.now ?? now, extra.editId)

  expect(result).toEqual({ ok: true, booking: input })
})

const untitled = { roomId: 'a', date: FUTURE, start: '10:00', end: '11:00' }

test.each([
  ['absent', untitled],
  ['empty', { ...untitled, title: '' }],
  ['spaces only', { ...untitled, title: '   ' }],
])('BR-13 valid: %s title is not saved', (_name, input) => {
  expect(validateBooking(input, office, [], now)).toStrictEqual({ ok: true, booking: untitled })
})

test('BR-13 valid: the trimmed title is saved', () => {
  const result = validateBooking(candidate('10:00', '11:00', { title: ' AB ' }), office, [], now)

  expect(result).toEqual({ ok: true, booking: candidate('10:00', '11:00', { title: 'AB' }) })
})

const invalid: [...Case, errors: string[]][] = [
  ['BR-1', '08:30-09:30', candidate('08:30', '09:30'), {}, ['BR-1 start']],
  ['BR-1', '17:30-18:30', candidate('17:30', '18:30'), {}, ['BR-1 end']],
  ['BR-2', '10:00-10:00', candidate('10:00', '10:00'), {}, ['BR-2 end']],
  ['BR-2', '11:00-10:00', candidate('11:00', '10:00'), {}, ['BR-2 end']],
  ['BR-4', '10:00-12:30', candidate('10:00', '12:30'), {}, ['BR-4 end']],
  ['BR-5', '10:15-11:00', candidate('10:15', '11:00'), {}, ['BR-5 start']],
  ['BR-5', '10:00-10:45', candidate('10:00', '10:45'), {}, ['BR-5 end']],
  ['BR-3', '10:00-10:15', candidate('10:00', '10:15'), {}, ['BR-5 end', 'BR-3 end']],
  ['BR-8', 'start 10:00, now 10:01', today('10:00', '11:00'), { now: at('10:01') }, ['BR-8 start']],
  ['BR-8', 'start 17:30, now 17:31', today('17:30', '18:00'), { now: at('17:31') }, ['BR-8 start']],
  ['BR-9', 'yesterday', candidate('10:00', '11:00', { date: '2026-12-22' }), {}, ['BR-9 date']],
  ['BR-11', 'edit moves to a past date', candidate('10:00', '11:00', { date: '2026-12-22' }), edit, ['BR-9 date']],
  ['BR-13', 'one character with spaces', candidate('10:00', '11:00', { title: ' A ' }), {}, ['BR-13 title']],
  ['BR-13', '101 characters', candidate('10:00', '11:00', { title: 'x'.repeat(101) }), {}, ['BR-13 title']],
  ['BR-15', 'room of another office', candidate('10:00', '11:00', { roomId: 'yakor' }), edit, ['BR-15 roomId']],
]

test.each(invalid)('%s not valid: %s', (_br, _name, input, extra = {}, errors) => {
  const result = validateBooking(input, office, extra.bookings ?? [], extra.now ?? now, extra.editId)

  expect(result).toMatchObject({ ok: false, code: 'VALIDATION' })
  expect(!result.ok && result.code === 'VALIDATION' && result.errors.map((e) => `${e.rule} ${e.field}`)).toEqual(errors)
})

const conflicts: [br: string, name: string, existing: [string, string], input: CreateBookingBody][] = [
  ['BR-6', 'same time', ['10:00', '11:00'], candidate('10:00', '11:00')],
  ['BR-6', 'overlaps the end', ['10:00', '11:00'], candidate('10:30', '11:30')],
  ['BR-6', 'overlaps the start', ['10:00', '11:00'], candidate('09:30', '11:30')],
  ['BR-6', 'contains the existing', ['10:30', '11:00'], candidate('10:00', '12:00')],
  ['BR-6', 'inside the existing', ['10:00', '12:00'], candidate('10:30', '11:00')],
]

test.each(conflicts)('%s conflict: %s', (_br, _name, [start, end], input) => {
  const existing = booking(start, end)

  expect(validateBooking(input, office, [existing], now)).toEqual({ ok: false, code: 'CONFLICT', conflict: existing })
})

const inB = booking('10:00', '11:00', { id: 'in-b', roomId: 'b' })

test.each([
  ['BR-7', 'edit overlaps another booking', booking('11:00', '12:00'), candidate('10:30', '11:30')],
  ['BR-11', 'edit moves to an occupied room', inB, candidate('10:00', '11:00', { roomId: 'b' })],
])('%s conflict: %s', (_br, _name, other, input) => {
  const result = validateBooking(input, office, [own, other], now, own.id)

  expect(result).toEqual({ ok: false, code: 'CONFLICT', conflict: other })
})

test('BR-6: 422 comes before 409', () => {
  const result = validateBooking(candidate('10:00', '11:00', { title: 'A' }), office, [own], now)

  expect(result).toMatchObject({ ok: false, code: 'VALIDATION' })
})

test('BR-6: a title error also reports the conflict', () => {
  const result = validateBooking(candidate('10:00', '11:00', { title: 'A' }), office, [own], now)

  expect(result).toMatchObject({ ok: false, code: 'VALIDATION', conflict: own })
})

test('BR-8 with BR-10: at 10:00 a booking 10:00-11:00 is created and is view-only at once', () => {
  const result = validateBooking(today('10:00', '11:00'), office, [], at('10:00'))

  expect(result.ok && bookingState(result.booking, at('10:00'))).toBe('ongoing')
})

const base = candidate('10:00', '11:00')
const all = ['roomId', 'date', 'start', 'end']

test.each([
  ['BR-1', 'no body', undefined, all],
  ['BR-1', 'body is null', null, all],
  ['BR-1', 'body is a string', 'text', all],
  ['BR-1', 'no fields', {}, all],
  ['BR-1', 'time without a leading zero', { ...base, start: '9:00' }, ['start']],
  ['BR-1', 'time 24:00', { ...base, end: '24:00' }, ['end']],
  ['BR-1', 'time with seconds', { ...base, end: '11:00:00' }, ['end']],
  ['BR-5', 'time is a number', { ...base, start: 1000 }, ['start']],
  ['BR-9', 'date in another format', { ...base, date: '24.12.2026' }, ['date']],
  ['BR-9', 'impossible date', { ...base, date: '2027-02-30' }, ['date']],
  ['BR-13', 'title is a number', { ...base, title: 12 }, ['title']],
  ['BR-15', 'roomId is an array', { ...base, roomId: ['a'] }, ['roomId']],
])('%s malformed input: %s', (_br, _name, input, fields) => {
  const result = validateBooking(input, office, [], now)

  expect(!result.ok && result.code === 'VALIDATION' && result.errors.map((e) => `${e.rule} ${e.field}`)).toEqual(
    fields.map((field) => `INPUT ${field}`),
  )
})
