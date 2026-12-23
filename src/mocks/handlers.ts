import { delay, http, HttpResponse } from 'msw'
import type { ApiError, Booking, CreateBookingBody, Office } from '../api/types'
import { currentInstant } from '../clock'
import { endOptions, startOptions } from '../domain/options'
import { bookingState, officeNow, type Now } from '../domain/time'
import { validateBooking } from '../domain/validate'
import { getControls, resetCount, setControls, takeFailure } from './controls'
import { KEY, loadBookings, officeOf, saveBookings } from './db'
import { offices } from './seed'

const fail = (status: number, code: ApiError['code']) =>
  HttpResponse.json<ApiError>({ code, message: code }, { status })

/** Takes a one-time failure and waits. A returned answer is final, and the data does not change. */
async function begin(kind: 'read' | 'write') {
  const scenario = takeFailure(kind)
  await delay(getControls().delay)
  if (scenario === 'network') return HttpResponse.error()
  return scenario === 500 ? fail(500, 'INTERNAL') : undefined
}

/**
 * A save or delete. After the delay, `work` reads, checks and writes alone: a lock holds off the other tabs.
 * A data reset in the meantime drops it.
 */
async function change(work: () => Response) {
  const resets = resetCount
  const failure = await begin('write')
  if (failure) return failure
  return navigator.locks.request(KEY, () => (resets === resetCount ? work() : HttpResponse.error()))
}

/** `null` if the body is not a JSON object. */
async function readBody(request: Request): Promise<Partial<CreateBookingBody> | null> {
  const body: unknown = await request.json().catch(() => null)
  return typeof body === 'object' && !Array.isArray(body) ? body : null
}

/**
 * A booking of 30 minutes that another user "made first", in the first free slot of the requested interval.
 * The edited booking also takes its slots. Undefined if no slot is free.
 */
function competitor(
  office: Office,
  bookings: Booking[],
  now: Now,
  { roomId, date, start, end }: CreateBookingBody,
): Booking | undefined {
  const day = { office, bookings, roomId, date }
  const slot = startOptions(day, now).find((o) => !o.unavailable && start <= o.time && o.time < end)?.time
  if (!slot) return undefined
  const [{ time: slotEnd }] = endOptions(day, slot)
  return { id: crypto.randomUUID(), roomId, date, start: slot, end: slotEnd, title: 'Встреча с отделом продаж' }
}

/** POST, or PATCH with `editId`. */
function save(input: unknown, office: Office, editId?: string) {
  const bookings = loadBookings()
  const now = officeNow(currentInstant(), office)
  const result = validateBooking(input, office, bookings, now, editId)
  if (!result.ok) return fail(result.code === 'CONFLICT' ? 409 : 422, result.code)
  const rival = getControls().write === 'conflict' && competitor(office, bookings, now, result.booking)
  if (rival) {
    setControls({ write: null })
    saveBookings([...bookings, rival])
    return fail(409, 'CONFLICT')
  }
  const booking = { id: editId ?? crypto.randomUUID(), ...result.booking }
  const isNew = editId === undefined
  saveBookings(isNew ? [...bookings, booking] : bookings.map((b) => (b.id === editId ? booking : b)))
  return HttpResponse.json(booking, { status: isNew ? 201 : 200 })
}

/** The saved booking for PATCH and DELETE, or the error answer: 404, then READ_ONLY. */
function findEditable(id: unknown) {
  const booking = loadBookings().find((b) => b.id === id)
  if (!booking) return { error: fail(404, 'NOT_FOUND') }
  const office = officeOf(booking.roomId)!
  if (bookingState(booking, officeNow(currentInstant(), office)) !== 'upcoming') {
    return { error: fail(422, 'READ_ONLY') }
  }
  return { booking, office }
}

export const handlers = [
  http.get('/api/offices', async () => {
    return (await begin('read')) ?? HttpResponse.json(offices)
  }),
  http.get('/api/bookings', async ({ request }) => {
    const failure = await begin('read')
    if (failure) return failure
    const date = new URL(request.url).searchParams.get('date')
    return HttpResponse.json(loadBookings().filter((booking) => booking.date === date))
  }),
  http.post('/api/bookings', async ({ request }) => {
    const body = await readBody(request)
    return change(() => {
      const office = officeOf(body?.roomId)
      return office ? save(body, office) : fail(422, 'VALIDATION')
    })
  }),
  http.patch('/api/bookings/:id', async ({ request, params }) => {
    const changes = await readBody(request)
    return change(() => {
      const { error, booking, office } = findEditable(params.id)
      if (error) return error
      if (!changes) return fail(422, 'VALIDATION')
      return save({ ...booking, ...changes }, office, booking.id)
    })
  }),
  http.delete('/api/bookings/:id', ({ params }) =>
    change(() => {
      const { error } = findEditable(params.id)
      if (error) return error
      saveBookings(loadBookings().filter((booking) => booking.id !== params.id))
      return new HttpResponse(null, { status: 204 })
    }),
  ),
]
