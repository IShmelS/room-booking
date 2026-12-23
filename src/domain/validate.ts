import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import type { Booking, CreateBookingBody, Office } from '../api/types'
import { findConflict, MAX_DURATION, STEP, toMinutes } from './slots'
import type { Now } from './time'

dayjs.extend(utc)

export const TITLE_MAX = 100 // BR-13

export type FieldError = {
  field: keyof CreateBookingBody
  /** 'INPUT': a missing value or a wrong type or format. */
  rule: 'INPUT' | `BR-${1 | 2 | 3 | 4 | 5 | 8 | 9 | 13 | 15}`
}

export type Validation =
  | { ok: true; booking: CreateBookingBody } // the title is trimmed
  // 422. `conflict` is set when only the title is wrong and the interval overlaps: the form shows both.
  | { ok: false; code: 'VALIDATION'; errors: FieldError[]; conflict?: Booking }
  | { ok: false; code: 'CONFLICT'; conflict: Booking } // 409

const isDate = (value: string) =>
  // The round trip rejects dates such as 2026-02-30.
  /^\d{4}-\d{2}-\d{2}$/.test(value) && dayjs.utc(value).format('YYYY-MM-DD') === value

const isTime = (value: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value)

/**
 * BR-1 to BR-9 and BR-11 to BR-15. For BR-10, use bookingState on the saved booking.
 * `input` is the full booking: for an edit, the saved booking with the changes included.
 */
export function validateBooking(
  input: unknown,
  office: Office,
  bookings: Booking[],
  now: Now,
  editId?: string,
): Validation {
  const raw = (typeof input === 'object' && input !== null ? input : {}) as Record<string, unknown>
  const text = (key: keyof CreateBookingBody) => {
    const value = raw[key]
    return typeof value === 'string' ? value : undefined
  }
  const errors: FieldError[] = []
  const fail = (field: FieldError['field'], rule: FieldError['rule']) => errors.push({ field, rule })

  const roomId = text('roomId')
  if (roomId === undefined) fail('roomId', 'INPUT')
  else if (!office.rooms.some((room) => room.id === roomId)) fail('roomId', 'BR-15')

  const date = text('date')
  if (date === undefined || !isDate(date)) fail('date', 'INPUT')
  else if (date < now.date) fail('date', 'BR-9')

  const [start, end] = (['start', 'end'] as const).map((field) => {
    const time = text(field)
    if (time === undefined || !isTime(time)) {
      fail(field, 'INPUT')
      return undefined
    }
    if (time < office.workingHours.start || time > office.workingHours.end) fail(field, 'BR-1')
    if (toMinutes(time) % STEP !== 0) fail(field, 'BR-5')
    return time
  })

  if (start !== undefined) {
    if (date === now.date && start < now.time) fail('start', 'BR-8')
    if (end !== undefined) {
      const duration = toMinutes(end) - toMinutes(start)
      if (duration <= 0) fail('end', 'BR-2')
      else if (duration < STEP) fail('end', 'BR-3')
      else if (duration > MAX_DURATION) fail('end', 'BR-4')
    }
  }

  const title = text('title')?.trim()
  if (title === undefined && raw.title !== undefined) fail('title', 'INPUT')
  else if (title && (title.length < 2 || title.length > TITLE_MAX)) fail('title', 'BR-13')

  // An empty title is no title: the booking gets no `title` key.
  const booking = { roomId, date, start, end, ...(title && { title }) } as CreateBookingBody
  const conflict = errors.every((e) => e.field === 'title') ? findConflict(bookings, booking, editId) : undefined
  if (errors.length) return { ok: false, code: 'VALIDATION', errors, ...(conflict && { conflict }) }
  return conflict ? { ok: false, code: 'CONFLICT', conflict } : { ok: true, booking }
}
