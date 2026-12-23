import type { Booking, CreateBookingBody, Office } from '../api/types'
import type { Now } from './time'

export const office: Office = {
  id: 'mayak',
  name: 'Mayak',
  rooms: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }],
  timeZone: 'Asia/Dubai',
  workingHours: { start: '09:00', end: '18:00' },
}

export const TODAY = '2026-12-23' // Wednesday
export const FUTURE = '2026-12-24'
export const now: Now = { date: TODAY, time: '08:00' }

export const booking = (start: string, end: string, rest: Partial<Booking> = {}): Booking => ({
  id: `${start}-${end}`,
  roomId: 'a',
  date: FUTURE,
  start,
  end,
  title: 'Sync',
  ...rest,
})

export const candidate = (start: string, end: string, rest: Partial<CreateBookingBody> = {}): CreateBookingBody => ({
  roomId: 'a',
  date: FUTURE,
  start,
  end,
  title: 'Sync',
  ...rest,
})
