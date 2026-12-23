import { useQuery } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { getBookings } from '../api/client'
import type { Booking, Office, Room } from '../api/types'
import { currentInstant } from '../clock'
import { startOptions } from '../domain/options'
import { bookingState, officeNow, type Now } from '../domain/time'
import { DayScale } from './DayScale'
import { Header } from './Header'
import { IdlePanel } from './IdlePanel'
import styles from './Schedule.module.css'
import { hhmm, segments } from './segments'
import { Failure, Loading } from './Status'
import status from './Status.module.css'

type Props = {
  offices: Office[]
  office: Office
  room: Room
  now: Now
  onOffice: (officeId: string) => void
  onRoom: (roomId: string) => void
}

const dayName = (date: string) =>
  new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(
    new Date(date),
  )

export function Schedule({ offices, office, room, now, onOffice, onRoom }: Props) {
  // Today at the first render only: the date must not move at midnight.
  const [date, setDate] = useState(() => officeNow(currentInstant(), office).date)
  const query = useQuery({ queryKey: ['bookings', date], queryFn: () => getBookings(date) })
  const heading = useRef<HTMLHeadingElement>(null)

  const loading = query.isPending || (query.isError && query.isFetching)
  const ready = !loading && !query.isError
  const bookings = query.data?.filter((b) => b.roomId === room.id) ?? []
  const day = segments(startOptions({ office, bookings, roomId: room.id, date }, now), bookings)
  const past = date < now.date

  // T5 opens the form here.
  const onSlot: (start: string) => void = () => {}
  const onBooking: (booking: Booking) => void = () => {}

  const retry = () => {
    heading.current?.focus() // the button goes away
    void query.refetch()
  }
  const free = day.find((s) => s.kind === 'free')
  const note = past ? 'Эта дата прошла. Брони можно только смотреть.' : bookings.length ? '' : 'Броней пока нет.'

  return (
    <>
      <Header
        offices={offices}
        office={office}
        roomId={room.id}
        date={date}
        today={now.date}
        onOffice={onOffice}
        onRoom={onRoom}
        onDate={setDate}
      />
      <h2 className={styles.day} ref={heading} tabIndex={-1}>
        {dayName(date)}
      </h2>
      <div className={styles.split}>
        <aside className={styles.panel} aria-label="Бронь" hidden={!ready}>
          {ready && (
            <IdlePanel
              past={past}
              free={free && hhmm(free.start)}
              editable={bookings.some((b) => bookingState(b, now) === 'upcoming')}
              onSlot={onSlot}
            />
          )}
        </aside>
        <section className={styles.view} aria-label={`Расписание, ${room.name}`} aria-busy={query.isFetching}>
          {loading ? (
            <Loading label="Загружаем брони…" />
          ) : query.isError ? (
            <Failure title="Не удалось загрузить брони" onRetry={retry}>
              Проверьте соединение и попробуйте ещё раз.
            </Failure>
          ) : (
            <>
              {note && <p className={status.note}>{note}</p>}
              <DayScale
                office={office}
                date={date}
                now={now}
                segments={day}
                heading={heading}
                onSlot={onSlot}
                onBooking={onBooking}
              />
            </>
          )}
        </section>
      </div>
    </>
  )
}
