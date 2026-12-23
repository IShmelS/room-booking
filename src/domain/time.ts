import type { Booking, Office } from '../api/types'

/** Office date (YYYY-MM-DD) and time (HH:mm). */
export type Now = { date: string; time: string }

export function officeNow(instant: Date, office: Pick<Office, 'timeZone'>): Now {
  // Not dayjs tz(): it is 1 hour ahead when the office time falls in a daylight saving gap of the browser zone.
  const format = new Intl.DateTimeFormat('en-US', {
    timeZone: office.timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
  const part = Object.fromEntries(format.formatToParts(instant).map((p) => [p.type, p.value]))
  return { date: `${part.year}-${part.month}-${part.day}`, time: `${part.hour}:${part.minute}` }
}

/** A booking that is not 'upcoming' is view-only (BR-10). */
export function bookingState(
  { date, start, end }: Pick<Booking, 'date' | 'start' | 'end'>,
  now: Now,
): 'upcoming' | 'ongoing' | 'finished' {
  if (date > now.date || (date === now.date && start > now.time)) return 'upcoming'
  return date === now.date && end > now.time ? 'ongoing' : 'finished'
}
