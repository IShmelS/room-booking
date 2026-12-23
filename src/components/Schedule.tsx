import { useQuery } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { getBookings } from '../api/client'
import type { Office, Room } from '../api/types'
import { currentInstant } from '../clock'
import { startOptions, type Day } from '../domain/options'
import { bookingState, officeNow, type Now } from '../domain/time'
import { BookingForm } from './BookingForm'
import { dayName } from './bookingText'
import { DayScale } from './DayScale'
import type { Draft } from './draft'
import { Header } from './Header'
import { IdlePanel } from './IdlePanel'
import styles from './Schedule.module.css'
import { hhmm, segments } from './segments'
import { Failure, Loading } from './Status'
import status from './Status.module.css'
import { useBookingForm } from './useBookingForm'

type Props = {
  offices: Office[]
  office: Office
  room: Room
  now: Now
  /** Restored after a reload. */
  draft?: Draft
  onOffice: (officeId: string) => void
  onRoom: (roomId: string) => void
}

export function Schedule({ offices, office, room, now, draft, onOffice, onRoom }: Props) {
  // Today at the first render only: the date must not move at midnight.
  const [date, setDate] = useState(() => draft?.values.date ?? officeNow(currentInstant(), office).date)
  const heading = useRef<HTMLHeadingElement>(null)
  const booking = useBookingForm({
    office,
    heading,
    draft,
    onSaved: (saved) => {
      setDate(saved.date)
      onRoom(saved.roomId)
    },
  })

  // An open form sets the date and the room of the view. "Закрыть" brings back the old ones.
  const form = booking.isOpen ? booking.values : undefined
  const viewDate = form?.date ?? date
  const roomId = form?.roomId ?? room.id
  const viewRoom = office.rooms.find((r) => r.id === roomId) ?? room

  const query = useQuery({ queryKey: ['bookings', viewDate], queryFn: () => getBookings(viewDate) })
  const loading = query.isPending || (query.isError && query.isFetching)
  const ready = !loading && !query.isError
  const bookings = query.data?.filter((b) => b.roomId === roomId) ?? []
  const target: Day = { office, bookings, roomId, date: viewDate, editId: booking.original?.id }
  const day = segments(startOptions(target, now), bookings)
  const past = viewDate < now.date
  const sending = booking.form.formState.isSubmitting

  const onSlot = (start: string) => {
    if (!form) return booking.create(target, start)
    if (sending) return
    booking.changeStart(target, start)
    document.getElementById('f-start')?.focus()
  }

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
        roomId={roomId}
        date={viewDate}
        locked={booking.isOpen}
        today={now.date}
        onOffice={onOffice}
        onRoom={onRoom}
        onDate={setDate}
      />
      <h2 className={styles.day} ref={heading} tabIndex={-1}>
        {dayName(viewDate)}
      </h2>
      <div className={styles.split}>
        <aside className={styles.panel} aria-label="Бронь" hidden={!form && !ready}>
          {form ? (
            <BookingForm
              booking={booking}
              office={office}
              day={target}
              now={now}
              updatedAt={query.isError ? 0 : query.dataUpdatedAt}
            />
          ) : ready && (
            <IdlePanel
              past={past}
              free={free && hhmm(free.start)}
              editable={bookings.some((b) => bookingState(b, now) === 'upcoming')}
              heading={heading}
              onSlot={onSlot}
            />
          )}
        </aside>
        <section className={styles.view} aria-label={`Расписание, ${viewRoom.name}`} aria-busy={query.isFetching}>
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
                date={viewDate}
                now={now}
                segments={day}
                heading={heading}
                onSlot={onSlot}
                selection={
                  form && {
                    start: form.start,
                    end: form.end,
                    bookingId: booking.original?.id,
                    bad: !!booking.form.formState.errors.start || booking.problem?.code === 'CONFLICT',
                    busy: sending,
                  }
                }
                onBooking={booking.edit}
              />
            </>
          )}
        </section>
      </div>
      <div className={styles.toast} role="status">
        {booking.toast}
      </div>
    </>
  )
}
