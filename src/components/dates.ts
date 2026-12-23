import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'

dayjs.extend(utc)

/** All dates are YYYY-MM-DD, and all date math is in UTC: no time zone can move a day. The last date is 31.12.9999. */
export const addTo = (date: string, count: number, unit: 'day' | 'month') => {
  const next = dayjs.utc(date).add(count, unit)
  return next.year() > 9999 ? '9999-12-31' : next.format('YYYY-MM-DD')
}

/** 0 is Monday. */
export const weekday = (date: string) => (dayjs.utc(date).day() + 6) % 7

const formatter = (options: Intl.DateTimeFormatOptions) => {
  const format = new Intl.DateTimeFormat('ru-RU', { ...options, timeZone: 'UTC' })
  return (date: string) => format.format(new Date(date))
}

const longDate = formatter({ weekday: 'short', day: 'numeric', month: 'long' })
const shortDate = formatter({ weekday: 'short', day: 'numeric', month: 'short' })
const month = formatter({ month: 'long' })

/** "чт, 24 декабря". In another year: "пт, 1 янв. 2027". */
export const dateText = (date: string, today: string) => {
  const year = date.slice(0, 4)
  return year === today.slice(0, 4) ? longDate(date) : `${shortDate(date)} ${year}`
}

/** "четверг, 24 декабря 2026 г." */
export const fullDate = formatter({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
/** "четверг, 24 декабря" */
export const dayName = formatter({ weekday: 'long', day: 'numeric', month: 'long' })
/** "24 декабря" */
export const dayAndMonth = formatter({ day: 'numeric', month: 'long' })
/** "декабрь 2026" */
export const monthAndYear = (date: string) => `${month(date)} ${date.slice(0, 4)}`
