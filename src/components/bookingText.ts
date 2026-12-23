import { ApiRequestError, NetworkError } from '../api/client'
import type { ApiError, Booking } from '../api/types'

export type Problem = ApiError['code'] | 'NETWORK'

export const problemOf = (error: unknown): Problem =>
  error instanceof NetworkError ? 'NETWORK' : error instanceof ApiRequestError ? error.code : 'INTERNAL'

export const span = ({ start, end }: Pick<Booking, 'start' | 'end'>) => `${start}–${end}`

export const dayName = (date: string) =>
  new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(
    new Date(date),
  )
