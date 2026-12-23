import type { Booking } from '../api/types'
import { offices, seedBookings } from './seed'

export const KEY = 'room-booking:bookings'
const FIELDS = ['id', 'roomId', 'date', 'start', 'end'] as const

export const officeOf = (roomId: unknown) => offices.find((office) => office.rooms.some((room) => room.id === roomId))

const isBooking = (value: unknown) => {
  const row = value as Partial<Booking> | null
  if (!row || (row.title !== undefined && typeof row.title !== 'string')) return false
  return FIELDS.every((field) => typeof row[field] === 'string') && !!officeOf(row.roomId)
}

export function saveBookings(bookings: Booking[]): void {
  localStorage.setItem(KEY, JSON.stringify(bookings))
}

/** Reads the storage each time, so a change from another tab shows. No data or corrupt data gives the seed. */
export function loadBookings(): Booking[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (Array.isArray(data) && data.every(isBooking)) return data as Booking[]
  } catch {
    // Not JSON: corrupt.
  }
  const seed = seedBookings()
  saveBookings(seed)
  return seed
}
