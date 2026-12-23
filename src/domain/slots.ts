import type { Booking } from '../api/types'

// Internal to src/domain.
export const STEP = 30
export const MAX_DURATION = 120

export const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3))

export const toTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`

/** The first booking that takes a part of the interval (BR-6). The edited booking does not count (BR-7). */
export function findConflict(
  bookings: Booking[],
  { roomId, date, start, end }: Pick<Booking, 'roomId' | 'date' | 'start' | 'end'>,
  editId?: string,
): Booking | undefined {
  return bookings.find(
    (b) => b.id !== editId && b.roomId === roomId && b.date === date && start < b.end && b.start < end,
  )
}
