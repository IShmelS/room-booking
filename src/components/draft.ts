import type { Booking, Office } from '../api/types'
import type { Values } from './useBookingForm'

/** The draft of the form (section 4.1). The key has the prefix that a data reset removes. */
export type Draft = { officeId: string; values: Values; original?: Booking }

const KEY = 'room-booking:draft'

export function hasDraft(): boolean {
  try {
    return sessionStorage.getItem(KEY) !== null
  } catch {
    return false // Blocked.
  }
}

export function removeDraft(): void {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    // Blocked: there is no draft.
  }
}

export function writeDraft(draft: Draft): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(draft))
  } catch {
    removeDraft() // Full: an old draft must not look saved.
  }
}

/** A wrong date or time breaks the render, so the shape is checked too. */
function isSlot({ roomId, date, start, end }: Partial<Values>): boolean {
  const day = new Date(String(date))
  return (
    typeof roomId === 'string' &&
    !Number.isNaN(day.getTime()) &&
    day.toISOString().slice(0, 10) === date &&
    [start, end].every((time) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(time)))
  )
}

/** A corrupt draft, or one with an unknown office or room, is removed. */
export function readDraft(offices: Office[]): Draft | undefined {
  if (!hasDraft()) return
  try {
    const draft = JSON.parse(sessionStorage.getItem(KEY)!) as Draft
    const { officeId, values, original } = draft
    const rooms = offices.find((o) => o.id === officeId)?.rooms
    if (
      rooms?.some((r) => r.id === values.roomId) &&
      typeof values.title === 'string' &&
      isSlot(values) &&
      (!original ||
        (typeof original.id === 'string' &&
          ['string', 'undefined'].includes(typeof original.title) &&
          isSlot(original)))
    )
      return draft
  } catch {
    // Corrupt.
  }
  removeDraft()
}
