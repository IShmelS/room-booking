import { delay, http, HttpResponse } from 'msw'
import { offices, seedBookings } from './seed'

const responseDelay = import.meta.env.MODE === 'test' ? 0 : 400

export const handlers = [
  http.get('/api/offices', async () => {
    await delay(responseDelay)
    return HttpResponse.json(offices)
  }),
  http.get('/api/bookings', async ({ request }) => {
    await delay(responseDelay)
    const date = new URL(request.url).searchParams.get('date')
    return HttpResponse.json(seedBookings().filter((booking) => booking.date === date))
  }),
]
