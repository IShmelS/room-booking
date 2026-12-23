import type { Booking, Office } from '../api/types'
import { findConflict, MAX_DURATION, STEP, toMinutes, toTime } from './slots'
import type { Now } from './time'

/** One room on one date, as the form sees it. `editId` is the edited booking. */
export type Day = { office: Office; bookings: Booking[]; roomId: string; date: string; editId?: string }

export type TimeOption = { time: string; unavailable?: 'past' | 'occupied' }

const isOccupied = ({ bookings, roomId, date, editId }: Day, start: string, end: string) =>
  findConflict(bookings, { roomId, date, start, end }, editId) !== undefined

export function startOptions(day: Day, now: Now): TimeOption[] {
  const { start, end } = day.office.workingHours
  const options: TimeOption[] = []
  for (let m = toMinutes(start); m + STEP <= toMinutes(end); m += STEP) {
    const time = toTime(m)
    if (day.date < now.date || (day.date === now.date && time < now.time)) {
      options.push({ time, unavailable: 'past' })
    } else if (isOccupied(day, time, toTime(m + STEP))) {
      options.push({ time, unavailable: 'occupied' })
    } else {
      options.push({ time })
    }
  }
  return options
}

export function endOptions(day: Day, start: string): TimeOption[] {
  const from = toMinutes(start)
  const last = Math.min(from + MAX_DURATION, toMinutes(day.office.workingHours.end))
  const options: TimeOption[] = []
  for (let m = from + STEP; m <= last; m += STEP) {
    const time = toTime(m)
    options.push(isOccupied(day, start, time) ? { time, unavailable: 'occupied' } : { time })
  }
  return options
}

/**
 * Section 2.2. Omit `previous` for a new booking (1 hour); give it on a start change to keep its duration.
 * A shorter interval is used if that one does not fit, and undefined if none fits.
 */
export function defaultEnd(day: Day, start: string, previous?: { start: string; end: string }): string | undefined {
  const duration = previous ? toMinutes(previous.end) - toMinutes(previous.start) : 60
  const latest = toTime(toMinutes(start) + duration)
  return endOptions(day, start).findLast((o) => !o.unavailable && o.time <= latest)?.time
}
