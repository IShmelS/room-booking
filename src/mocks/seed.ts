import dayjs from 'dayjs'
import timezone from 'dayjs/plugin/timezone'
import utc from 'dayjs/plugin/utc'
import type { Booking, Office } from '../api/types'

dayjs.extend(utc)
dayjs.extend(timezone)

// Asia/Dubai is UTC+4 with no daylight saving time.
const office = { timeZone: 'Asia/Dubai', workingHours: { start: '09:00', end: '18:00' } }

export const offices: Office[] = [
  { id: 'mayak', name: 'Маяк', rooms: [{ id: 'fonar', name: 'Фонарь' }, { id: 'linza', name: 'Линза' }], ...office },
  { id: 'prichal', name: 'Причал', rooms: [{ id: 'yakor', name: 'Якорь' }], ...office },
]

/** Bookings around "today" of the office, so the demo is not empty on any day. */
export function seedBookings(): Booking[] {
  const now = dayjs().tz(office.timeZone)
  const today = now.format('YYYY-MM-DD')
  const yesterday = now.subtract(1, 'day').format('YYYY-MM-DD')

  const rows: [roomId: string, start: string, end: string, title: string, date?: string][] = [
    ['fonar', '09:30', '10:00', 'Планёрка поддержки'],
    ['fonar', '10:30', '12:00', 'Разбор макетов'],
    ['fonar', '13:30', '14:30', 'Ретроспектива'],
    ['fonar', '15:00', '16:00', 'Собеседование, аналитик'],
    ['fonar', '16:00', '16:30', 'Созвон с подрядчиком'],
    ['linza', '11:00', '12:00', 'Сверка бюджета'],
    ['linza', '14:30', '16:00', 'Обучение новичков'],
    ['linza', '17:00', '17:30', 'Согласование договора аренды и плана переезда на второй этаж вместе с юристами и службой охраны'],
    ['yakor', '12:00', '13:00', 'Приёмка поставки'],
    ['yakor', '15:30', '16:30', 'Демо команды'],
    ['fonar', '10:00', '11:30', 'Итоги недели', yesterday],
  ]

  return rows.map(([roomId, start, end, title, date = today], index) => ({
    id: String(index + 1),
    roomId,
    date,
    start,
    end,
    title,
  }))
}
