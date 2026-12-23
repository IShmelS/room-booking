import type { Booking } from '../api/types'

/** BR-13: the text that the UI shows for a booking. */
export const bookingTitle = ({ title, start }: Pick<Booking, 'title' | 'start'>): string =>
  title || `Сотрудник #1 ${start}`
