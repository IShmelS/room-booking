import { useEffect, useRef, useState } from 'react'
import type { Booking, Office } from '../api/types'
import { endOptions, startOptions, type Day, type TimeOption } from '../domain/options'
import type { Now } from '../domain/time'
import { bookingTitle } from '../domain/title'
import { validateBooking } from '../domain/validate'
import styles from './BookingForm.module.css'
import { span, type Problem } from './bookingText'
import button from './button.module.css'
import { DateInput } from './DateInput'
import { DeleteDialog } from './DeleteDialog'
import { hasDraft } from './draft'
import fields from './field.module.css'
import status from './Status.module.css'
import type { useBookingForm } from './useBookingForm'

const BANNERS: Record<Exclude<Problem, 'CONFLICT'>, [string, string]> = {
  VALIDATION: ['Бронь не сохранена', 'Сервер не принял данные. Проверьте название, дату и время.'],
  READ_ONLY: ['Бронь уже началась', 'Изменить или удалить её нельзя. Нажмите «Закрыть».'],
  NOT_FOUND: [
    'Этой брони больше нет',
    'Её удалили, пока вы меняли данные. Данные остались в форме. Чтобы забронировать заново, закройте форму и создайте новую бронь.',
  ],
  INTERNAL: ['Бронь не сохранена', 'На сервере произошла ошибка. Данные остались в форме, отправьте их ещё раз.'],
  NETWORK: [
    'Нет связи с сервером, бронь не сохранена',
    'Данные остались в форме. Проверьте соединение и отправьте ещё раз.',
  ],
}

type Props = {
  booking: ReturnType<typeof useBookingForm>
  office: Office
  /** The room and the date of the form, with their bookings. */
  day: Day
  now: Now
  /** The list has newer data than this time. */
  updatedAt: number
}

export function BookingForm({ booking, office, day, now, updatedAt }: Props) {
  const { values, original, problem, form } = booking
  const { errors, isSubmitting, submitCount } = form.formState
  const [deleting, setDeleting] = useState(false)
  const element = useRef<HTMLFormElement>(null)
  const saveButton = useRef<HTMLButtonElement>(null)

  // The focus on the title can leave the heading above the screen.
  useEffect(() => {
    element.current?.scrollIntoView({ block: 'nearest' })
  }, [])

  // After a failed submit: the banner, or else the first field with an error.
  useEffect(() => {
    element.current?.querySelector<HTMLElement>('[role=alert], [aria-invalid=true]')?.focus()
  }, [submitCount])

  let banner = problem && problem.code !== 'CONFLICT' ? BANNERS[problem.code] : undefined
  if (problem?.code === 'NETWORK' && hasDraft()) {
    banner = [BANNERS.NETWORK[0], 'Черновик сохранён. Проверьте соединение и отправьте ещё раз. Кнопка «Закрыть» удалит черновик.']
  }
  if (problem?.code === 'CONFLICT') {
    const result = validateBooking(values, office, day.bookings, now, day.editId)
    const other: Booking | undefined = result.ok ? undefined : result.conflict
    banner = [
      'Это время уже занято. Выберите другое.',
      [
        other && `Его занимает «${bookingTitle(other)}», ${span(other)}.`,
        updatedAt > problem.at && 'Расписание обновлено.',
        'Остальные данные остались в форме.',
      ]
        .filter(Boolean)
        .join(' '),
    ]
  }
  const timeError = errors.start?.message ?? errors.end?.message

  const invalid = (bad: boolean, id: string) => (bad ? { 'aria-invalid': true, 'aria-describedby': id } : {})
  const timeInvalid = timeError ? invalid(true, 'e-time') : invalid(problem?.code === 'CONFLICT', 'f-banner')

  const time = (key: 'start' | 'end', label: string, options: TimeOption[], change: (time: string) => void) => (
    <div className={fields.field}>
      <label htmlFor={`f-${key}`}>{label}</label>
      <select
        id={`f-${key}`}
        value={values[key]}
        disabled={isSubmitting}
        onChange={(e) => change(e.target.value)}
        {...timeInvalid}
      >
        {options.map(({ time: option, unavailable }) => (
          <option key={option} value={option} disabled={unavailable !== undefined}>
            {option}
            {unavailable &&
              option !== values[key] &&
              ` (${unavailable === 'past' ? 'прошло' : key === 'start' ? 'занято' : 'пересекается'})`}
          </option>
        ))}
      </select>
    </div>
  )

  return (
    <>
      <form
        ref={element}
        className={styles.form}
        noValidate
        aria-labelledby="form-heading"
        onSubmit={(e) => {
          e.preventDefault()
          if (isSubmitting || saveButton.current?.dataset.sent) return
          // The state is one render late for a fast second click: the attribute is not.
          saveButton.current!.dataset.sent = 'true'
          saveButton.current!.focus() // the fields are disabled during the request
          const date = element.current!.querySelector<HTMLInputElement>('#f-date')!.value
          void booking.submit(date).finally(() => delete saveButton.current?.dataset.sent)
        }}
      >
        <h3 id="form-heading">{original ? 'Изменить бронь' : 'Новая бронь'}</h3>
        <p className={styles.hint}>Чтобы перейти к другому офису или другой брони, закройте форму.</p>
        {banner && (
          <div id="f-banner" className={status.fail} role="alert" tabIndex={-1}>
            <strong>{banner[0]}</strong>
            {banner[1]}
          </div>
        )}
        {booking.restored && (
          <div className={status.note} role="status">
            <strong>Черновик восстановлен</strong>
            Данные ещё не сохранены. Проверьте их и отправьте. Кнопка «Закрыть» удалит черновик.
          </div>
        )}
        <div className={fields.field}>
          <label htmlFor="f-title">Название (необязательно)</label>
          <input
            id="f-title"
            autoComplete="off"
            autoFocus
            disabled={isSubmitting}
            {...invalid(!!errors.title, 'e-title')}
            {...form.register('title', { onChange: () => form.clearErrors('title') })}
          />
          <p className={styles.error} id="e-title">
            {errors.title?.message}
          </p>
        </div>
        <div className={fields.field}>
          <label htmlFor="f-room">Комната</label>
          <select
            id="f-room"
            value={values.roomId}
            disabled={isSubmitting}
            aria-describedby="f-office"
            onChange={(e) => booking.change({ roomId: e.target.value })}
          >
            {office.rooms.map((room) => (
              <option key={room.id} value={room.id}>
                {room.name}
              </option>
            ))}
          </select>
          <p className={styles.hint} id="f-office">
            Офис «{office.name}»
          </p>
        </div>
        <div className={fields.field}>
          <label htmlFor="f-date">Дата</label>
          <DateInput
            id="f-date"
            keepInvalid
            min={now.date}
            required
            value={values.date}
            disabled={isSubmitting}
            onChange={(date) => booking.change({ date })}
            {...invalid(!!errors.date, 'e-date')}
          />
          <p className={styles.error} id="e-date">
            {errors.date?.message}
          </p>
        </div>
        <div className={fields.field}>
          <div className={styles.pair}>
            {time('start', 'Начало', startOptions(day, now), (from) => booking.changeStart(day, from))}
            {time('end', 'Конец', endOptions(day, values.start), (end) => booking.change({ end }))}
          </div>
          <p className={styles.error} id="e-time">
            {timeError}
          </p>
        </div>
        {/* No blur on mouse down: a date that applies on blur can remove an error and move the button away. */}
        <div className={styles.actions} onMouseDown={(e) => e.preventDefault()}>
          <button ref={saveButton} className={button.main} aria-disabled={isSubmitting}>
            {isSubmitting ? 'Сохраняем…' : original ? 'Сохранить' : 'Забронировать'}
          </button>
          <button
            type="button"
            className={button.btn}
            aria-disabled={isSubmitting}
            onClick={() => !isSubmitting && booking.close()}
          >
            Закрыть
          </button>
          {original && (
            <button
              type="button"
              className={`${button.danger} ${styles.delete}`}
              aria-disabled={isSubmitting}
              onClick={(e) => {
                if (isSubmitting) return
                e.currentTarget.focus() // a mouse click gives no focus here, and the dialog returns it on close
                setDeleting(true)
              }}
            >
              Удалить
            </button>
          )}
        </div>
      </form>
      {original && deleting && (
        <DeleteDialog booking={original} onKeep={() => setDeleting(false)} onDeleted={() => booking.deleted()} />
      )}
    </>
  )
}
