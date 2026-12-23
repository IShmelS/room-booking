import type { ApiError, Booking, CreateBookingBody, Office, UpdateBookingBody } from './types'

/** The server answered with an error status. */
export class ApiRequestError extends Error {
  readonly status: number
  readonly code: ApiError['code']

  constructor(status: number, code: ApiError['code'], message?: string) {
    super(message)
    this.status = status
    this.code = code
  }
}

/** The request got no answer. */
export class NetworkError extends Error {}

async function request(path: string, method = 'GET', body?: object): Promise<Response> {
  let response: Response
  try {
    response = await fetch(path, {
      method,
      headers: body && { 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
    })
  } catch (cause) {
    throw new NetworkError('Network failure', { cause })
  }
  if (!response.ok) {
    // An error page from a proxy or a host is not JSON.
    const error = (await response.json().catch(() => null)) as ApiError | null
    throw new ApiRequestError(response.status, error?.code ?? 'INTERNAL', error?.message)
  }
  return response
}

const bookingPath = (id: string) => `/api/bookings/${encodeURIComponent(id)}`

export const getOffices = async (): Promise<Office[]> => (await request('/api/offices')).json()

export const getBookings = async (date: string): Promise<Booking[]> =>
  (await request(`/api/bookings?date=${encodeURIComponent(date)}`)).json()

export const createBooking = async (body: CreateBookingBody): Promise<Booking> =>
  (await request('/api/bookings', 'POST', body)).json()

export const updateBooking = async (id: string, body: UpdateBookingBody): Promise<Booking> =>
  (await request(bookingPath(id), 'PATCH', body)).json()

export const deleteBooking = async (id: string): Promise<void> => {
  await request(bookingPath(id), 'DELETE')
}
