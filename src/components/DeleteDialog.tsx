import { useMutation } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { deleteBooking } from '../api/client'
import type { Booking } from '../api/types'
import { problemOf, span } from './bookingText'
import button from './button.module.css'
import { dayName } from './dates'
import styles from './DeleteDialog.module.css'
import { Icon } from './Icon'
import status from './Status.module.css'

type Props = { booking: Booking; onKeep: () => void; onDeleted: () => Promise<void> }

export function DeleteDialog({ booking, onKeep, onDeleted }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const failure = useRef<HTMLDivElement>(null)
  const sent = useRef(false)
  const removal = useMutation({
    mutationFn: () =>
      deleteBooking(booking.id).catch((error: unknown) => {
        if (problemOf(error) !== 'NOT_FOUND') throw error // already deleted: a success
      }),
    onSuccess: onDeleted,
    onError: () => (sent.current = false),
  })
  const problem = removal.error && problemOf(removal.error)

  useEffect(() => {
    if (!dialog.current!.open) dialog.current!.showModal()
  }, [])
  useEffect(() => {
    failure.current?.focus()
  }, [removal.error])

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby="delete-heading"
      onCancel={(e) => sent.current && e.preventDefault()}
      // The browser closes on a second Escape even so.
      onClose={() => (sent.current ? dialog.current?.showModal() : onKeep())}
    >
      <h2 id="delete-heading">Удалить бронь?</h2>
      <p>
        {booking.title ? `«${booking.title}»` : 'Бронь без названия'}, {dayName(booking.date)}, {span(booking)}. Вернуть её будет нельзя.
      </p>
      {problem && (
        <div ref={failure} className={status.fail} role="alert" tabIndex={-1}>
          <strong>Не удалось удалить бронь</strong>
          {problem === 'READ_ONLY'
            ? 'Бронь уже началась, удалить её нельзя. Нажмите «Оставить».'
            : `${problem === 'NETWORK' ? 'Нет связи с сервером.' : 'На сервере произошла ошибка.'} Бронь осталась в расписании, попробуйте ещё раз.`}
        </div>
      )}
      <div className={styles.actions}>
        <button
          type="button"
          className={button.btn}
          aria-disabled={removal.isPending}
          onClick={() => !sent.current && dialog.current?.close()}
        >
          <Icon name="keep" />
          Оставить
        </button>
        <button
          type="button"
          className={button.danger}
          aria-disabled={removal.isPending}
          onClick={() => {
            if (sent.current) return
            sent.current = true
            removal.mutate()
          }}
        >
          <Icon name="delete" />
          {removal.isPending ? 'Удаляем…' : 'Удалить'}
        </button>
      </div>
    </dialog>
  )
}
