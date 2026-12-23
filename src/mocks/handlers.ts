import { delay, http, HttpResponse } from 'msw'
import type { ApiError, Booking, CreateBookingBody, Office } from '../api/types'
import { currentInstant } from '../clock'
import { endOptions } from '../domain/options'
import { bookingState, officeNow } from '../domain/time'
import { validateBooking } from '../domain/validate'
import { getControls, takeScenario } from './controls'
import { loadBookings, officeOf, saveBookings } from './db'
import { offices } from './seed'

const fail = (status: number, code: ApiError['code']) =>
  HttpResponse.json<ApiError>({ code, message: code }, { status })

/** Takes the one-time scenario and waits. `failure`, if set, is the answer, and the data does not change. */
async function begin(kind: 'read' | 'write') {
  const scenario = takeScenario(kind)
  await delay(getControls().delay)
  const failure =
    scenario === 'network' ? HttpResponse.error() : scenario === 500 ? fail(500, 'INTERNAL') : undefined
  return { failure, conflict: scenario === 'conflict' }
}

/** `null` if the body is not a JSON object. */
async function readBody(request: Request): Promise<Partial<CreateBookingBody> | null> {
  const body: unknown = await request.json().catch(() => null)
  return typeof body === 'object' && !Array.isArray(body) ? body : null
}

/** A booking of 30 minutes that another user "made first" at the start of the interval. */
function competitor(office: Office, { roomId, date, start }: CreateBookingBody): Booking {
  const [{ time: end }] = endOptions({ office, bookings: [], roomId, date }, start)
  return { id: crypto.randomUUID(), roomId, date, start, end, title: 'Встреча с отделом продаж' }
}

/** POST, or PATCH with `editId`. */
function save(input: unknown, office: Office, conflict: boolean, editId?: string) {
  const bookings = loadBookings()
  const result = validateBooking(input, office, bookings, officeNow(currentInstant(), office), editId)
  if (!result.ok) return fail(result.code === 'CONFLICT' ? 409 : 422, result.code)
  if (conflict) {
    saveBookings([...bookings, competitor(office, result.booking)])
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
    const { failure } = await begin('read')
    return failure ?? HttpResponse.json(offices)
  }),
  http.get('/api/bookings', async ({ request }) => {
    const { failure } = await begin('read')
    if (failure) return failure
    const date = new URL(request.url).searchParams.get('date')
    return HttpResponse.json(loadBookings().filter((booking) => booking.date === date))
  }),
  http.post('/api/bookings', async ({ request }) => {
    const { failure, conflict } = await begin('write')
    if (failure) return failure
    const body = await readBody(request)
    const office = officeOf(body?.roomId)
    return office ? save(body, office, conflict) : fail(422, 'VALIDATION')
  }),
  http.patch('/api/bookings/:id', async ({ request, params }) => {
    const { failure, conflict } = await begin('write')
    if (failure) return failure
    const changes = await readBody(request)
    const { error, booking, office } = findEditable(params.id)
    if (error) return error
    if (!changes) return fail(422, 'VALIDATION')
    return save({ ...booking, ...changes }, office, conflict, booking.id)
  }),
  http.delete('/api/bookings/:id', async ({ params }) => {
    const { failure } = await begin('write')
    if (failure) return failure
    const { error } = findEditable(params.id)
    if (error) return error
    saveBookings(loadBookings().filter((booking) => booking.id !== params.id))
    return new HttpResponse(null, { status: 204 })
  }),
]
