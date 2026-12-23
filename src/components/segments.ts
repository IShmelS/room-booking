import type { Booking } from '../api/types'
import type { TimeOption } from '../domain/options'

export const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))
export const hhmm = (total: number) =>
  `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`

export type Segment =
  | { kind: 'booking'; start: number; end: number; booking: Booking }
  | { kind: 'free' | 'gone'; start: number; end: number }

/** The day from top to bottom: bookings, runs of free time and runs of past time. In minutes. */
export function segments(starts: TimeOption[], bookings: Booking[]): Segment[] {
  const out: Segment[] = []
  for (const { time, unavailable } of starts) {
    const start = minutes(time)
    const last = out.at(-1)
    if (last && start < last.end) continue // inside a booking
    const booking = bookings.find((b) => b.start === time)
    if (booking) {
      out.push({ kind: 'booking', start, end: minutes(booking.end), booking })
      continue
    }
    const kind = unavailable === 'past' ? 'gone' : 'free'
    if (last?.kind === kind) last.end = start + 30
    else out.push({ kind, start, end: start + 30 })
  }
  return out
}
