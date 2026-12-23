import dayjs from 'dayjs'
import timezone from 'dayjs/plugin/timezone'
import utc from 'dayjs/plugin/utc'
import type { Booking, Office } from '../api/types'

dayjs.extend(utc)
dayjs.extend(timezone)

/** Office date (YYYY-MM-DD) and time (HH:mm). */
export type Now = { date: string; time: string }

export function officeNow(instant: Date, office: Pick<Office, 'timeZone'>): Now {
  const local = dayjs(instant).tz(office.timeZone)
  return { date: local.format('YYYY-MM-DD'), time: local.format('HH:mm') }
}

/** A booking that is not 'upcoming' is view-only (BR-10). */
export function bookingState(
  { date, start, end }: Pick<Booking, 'date' | 'start' | 'end'>,
  now: Now,
): 'upcoming' | 'ongoing' | 'finished' {
  if (date > now.date || (date === now.date && start > now.time)) return 'upcoming'
  return date === now.date && end > now.time ? 'ongoing' : 'finished'
}
