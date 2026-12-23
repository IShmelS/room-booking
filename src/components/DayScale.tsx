import type { RefObject } from 'react'
import type { Booking, Office } from '../api/types'
import { bookingState, type Now } from '../domain/time'
import { bookingTitle } from '../domain/title'
import styles from './DayScale.module.css'
import { Icon } from './Icon'
import { hhmm, minutes, type Segment } from './segments'
import { useKeepFocus } from './useKeepFocus'

/** The interval of the open form. `bookingId` is the edited booking, `bad` marks an error of the interval. */
export type Selection = { start: string; end: string; bookingId?: string; bad?: boolean; busy?: boolean }

type Props = {
  office: Office
  date: string
  now: Now
  segments: Segment[]
  /** Set while a form is open: the bookings are locked and the interval shows. */
  selection?: Selection
  /** Takes the focus when the focused row or booking goes away. */
  heading: RefObject<HTMLElement | null>
  onSlot: (start: string) => void
  onBooking: (booking: Booking) => void
}

const duration = (total: number) =>
  [total >= 60 && `${Math.floor(total / 60)} ч`, total % 60 && `${total % 60} мин`].filter(Boolean).join(' ')

export function DayScale({ office, date, now, segments, selection, heading, onSlot, onBooking }: Props) {
  const keepFocus = useKeepFocus(heading)
  const open = minutes(office.workingHours.start)
  const close = minutes(office.workingHours.end)
  const rows = (close - open) / 30
  const at = (start: number, end: number) => ({ gridRow: `${(start - open) / 30 + 1} / ${(end - open) / 30 + 1}` })

  const current = minutes(now.time)
  const nowOn = date === now.date && current >= open && current < close
  const nowRow = current - ((current - open) % 30)

  // Full hours, without the one that the "now" label covers.
  const hours = []
  for (let t = Math.ceil(open / 60) * 60; t <= close; t += 60) {
    if (!nowOn || Math.abs(t - current) >= 20) hours.push(t)
  }

  return (
    <div
      className={styles.scale}
      style={{ gridTemplateRows: `repeat(${rows}, minmax(44px, auto)) 20px` }}
    >
      {hours.map((t) => (
        <span key={t} className={styles.hour} aria-hidden="true" style={at(t, t + 30)}>
          {hhmm(t)}
        </span>
      ))}
      {segments.flatMap((segment) => {
        const { start, end } = segment
        if (segment.kind === 'gone') {
          return (
            <div key={`gone-${start}`} className={styles.gone} style={at(start, end)}>
              Прошло
            </div>
          )
        }
        if (segment.kind !== 'booking') {
          return Array.from({ length: (end - start) / 30 }, (_, i) => {
            const t = start + i * 30
            return (
              <button
                key={`slot-${t}`}
                ref={keepFocus}
                data-k={`slot-${hhmm(t)}`}
                aria-disabled={selection?.busy}
                type="button"
                className={styles.slot}
                style={at(t, t + 30)}
                aria-label={`${selection ? 'Выбрать начало' : 'Забронировать с'} ${hhmm(t)}`}
                onClick={() => onSlot(hhmm(t))}
              >
                <span>{i === 0 && `Свободно, ${duration(end - start)}`}</span>
                <b aria-hidden="true">
                  {hhmm(t)}
                  <Icon name="plus" />
                </b>
              </button>
            )
          })
        }

        const { booking } = segment
        const state = bookingState(booking, now)
        const editable = state === 'upcoming' && !selection
        const Row = editable ? 'button' : 'div'
        const time = `${booking.start}–${booking.end}`
        const title = bookingTitle(booking)
        const moved = selection?.start !== booking.start || selection.end !== booking.end
        const cut = selection && selection.start > booking.start && selection.start < booking.end
        const classes = [
          styles.bk,
          state === 'ongoing' && styles.live,
          state === 'finished' && styles.past,
          end - start === 30 && styles.short,
          selection?.bookingId === booking.id && moved && styles.sel,
          cut && styles.cut,
        ]
        return (
          <Row
            key={booking.id}
            className={classes.filter(Boolean).join(' ')}
            style={at(start, end)}
            {...(editable && {
              type: 'button' as const,
              ref: keepFocus,
              'data-k': `booking-${booking.id}`,
              'aria-label': `Изменить: ${title}, ${time}`,
              onClick: () => onBooking(booking),
            })}
          >
            <span className={styles.time}>{time}</span>
            <span className={styles.name}>{title}</span>
            {state === 'ongoing' && <span className={styles.tag}>Идёт сейчас</span>}
            {state === 'finished' && <span className={`${styles.tag} ${styles.done}`}>Завершена</span>}
            {editable && (
              <span className={styles.edit}>
                <Icon name="edit" />
                Изменить
              </span>
            )}
          </Row>
        )
      })}
      {selection && (
        <div
          className={`${styles.pick} ${selection.bad ? styles.bad : ''}`}
          style={at(minutes(selection.start), minutes(selection.end))}
        >
          <span>Ваш выбор</span>
        </div>
      )}
      {nowOn && (
        <div
          className={styles.nowline}
          style={{ ...at(nowRow, nowRow + 30), '--p': `${((current - nowRow) / 30) * 100}%` } as object}
        >
          <i />
          <span className={styles.tag}>
            <span className={styles.vh}>Сейчас </span>
            {now.time}
          </span>
        </div>
      )}
    </div>
  )
}
