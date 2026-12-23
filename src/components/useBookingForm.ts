import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, type RefObject } from 'react'
import { useForm, useWatch, type FieldErrors, type Resolver } from 'react-hook-form'
import { flushSync } from 'react-dom'
import { createBooking, updateBooking } from '../api/client'
import type { Booking, CreateBookingBody, Office, UpdateBookingBody } from '../api/types'
import { currentInstant } from '../clock'
import { defaultEnd, endOptions, type Day } from '../domain/options'
import { bookingState, officeNow } from '../domain/time'
import { bookingTitle } from '../domain/title'
import { TITLE_MAX, validateBooking } from '../domain/validate'
import { isFullDate, problemOf, span, type Problem } from './bookingText'

/** All values of the form are here (in React Hook Form). An empty title is no title. */
export type Values = { title: string; roomId: string; date: string; start: string; end: string }

/** Only the changed fields. A removed title is `title: ""`. */
function changes(original: Booking, values: Values): UpdateBookingBody {
  const saved: Values = { ...original, title: original.title ?? '' }
  const next: Values = { ...values, title: values.title.trim() }
  const keys = ['title', 'roomId', 'date', 'start', 'end'] as const
  // Start and end go together: another user can have moved the booking, and the server must check what is in the form.
  const moved = next.start !== saved.start || next.end !== saved.end
  return Object.fromEntries(
    keys
      .filter((key) => next[key] !== saved[key] || (moved && (key === 'start' || key === 'end')))
      .map((key) => [key, next[key]]),
  )
}

type Options = {
  office: Office
  /** Takes the focus after a save or a delete. */
  heading: RefObject<HTMLElement | null>
  onSaved: (booking: Booking) => void
}

export function useBookingForm({ office, heading, onSaved }: Options) {
  const client = useQueryClient()
  /** Set while the form is open. `original` is the edited booking, `opener` gets the focus back. */
  const [open, setOpen] = useState<{ original?: Booking; opener?: string }>()
  const [problem, setProblem] = useState<{ code: Problem; at: number }>()
  const [toast, setToast] = useState({ text: '' }) // an object: each toast restarts the timer
  const original = open?.original

  useEffect(() => {
    if (!toast.text) return
    const timer = setTimeout(() => setToast({ text: '' }), 3500)
    return () => clearTimeout(timer)
  }, [toast])

  const bookingsOn = (date: string) => client.getQueryData<Booking[]>(['bookings', date]) ?? []
  const refresh = () => client.invalidateQueries({ queryKey: ['bookings'] })

  const resolver: Resolver<Values> = (values) => {
    const now = officeNow(currentInstant(), office)
    // A booking that has started is view-only: the server says so (READ_ONLY), not the field errors.
    if (original && bookingState(original, now) !== 'upcoming') return { values, errors: {} }
    const result = validateBooking(values, office, bookingsOn(values.date), now, original?.id)
    if (result.ok) return { values, errors: {} }

    const errors: FieldErrors<Values> = {}
    const set = (field: keyof Values, message: string, type = 'rule') => (errors[field] = { type, message })
    const rules = result.code === 'VALIDATION' ? result.errors : []
    const length = values.title.trim().length
    for (const { field, rule } of rules) {
      if (field === 'title') {
        set(
          field,
          length > TITLE_MAX
            ? `Название длиннее ${TITLE_MAX} символов, сейчас ${length}. Сократите его.`
            : `Введите от 2 до ${TITLE_MAX} символов или оставьте поле пустым.`,
        )
      } else if (rule === 'BR-9') set(field, 'Эта дата прошла. Выберите сегодня или позже.')
      else if (rule === 'BR-8') set(field, 'Это время уже прошло. Выберите другое.')
      else set(field === 'date' || field === 'roomId' ? field : 'start', 'Проверьте дату и время.')
    }
    if (errors.date) delete errors.start // one reason is enough
    const { conflict } = result
    if (conflict) {
      const message = `Пересекается с бронью «${bookingTitle(conflict)}», ${span(conflict)}. Выберите другое время.`
      set('start', message, 'conflict')
    }
    return { values: {}, errors }
  }

  const form = useForm<Values>({ resolver, reValidateMode: 'onSubmit', shouldFocusError: false })
  const values = useWatch({ control: form.control }) as Values

  const save = useMutation({
    mutationFn: ({ title, ...rest }: Values) => {
      if (original) return updateBooking(original.id, changes(original, { title, ...rest }))
      const body: CreateBookingBody = { ...rest, ...(title.trim() && { title: title.trim() }) }
      return createBooking(body)
    },
  })

  const start = (initial: Values, booking?: Booking) => {
    form.reset(initial)
    setProblem(undefined)
    setOpen({ original: booking, opener: (document.activeElement as HTMLElement | null)?.dataset.k })
  }

  const leave = (opener?: string) => {
    flushSync(() => setOpen(undefined))
    const target = opener ? document.querySelector<HTMLElement>(`[data-k="${opener}"]`) : null
    ;(target ?? heading.current)?.focus()
  }

  const send = form.handleSubmit(async (sent) => {
    let saved: Booking
    try {
      saved = await save.mutateAsync(sent)
    } catch (error) {
      const code = problemOf(error)
      setProblem({ code, at: Date.now() })
      if (code !== 'INTERNAL' && code !== 'READ_ONLY') void refresh()
      return
    }
    onSaved(saved) // the server has the truth: another user can have moved the booking
    await refresh() // the form stays busy until the list has the saved booking
    const name = bookingTitle(saved)
    setToast({ text: original ? `Изменения в брони «${name}» сохранены` : `Бронь «${name}» создана` })
    leave()
  }, (errors) => {
    // The list is where the conflict comes from. Another user can have freed the time since.
    if (errors.start?.type === 'conflict') void refresh()
  })

  /** The old banner goes first: this submit can fail before a request. */
  const submit = async (dateText: string) => {
    setProblem(undefined)
    if (isFullDate(dateText)) return send()
    // `values.date` still has the old date: do not save on it.
    form.setError('date', { message: 'Введите дату полностью, например 24.12.2026.' })
    document.getElementById('f-date')?.focus()
  }

  return {
    isOpen: open !== undefined,
    original,
    values,
    form,
    problem,
    toast: toast.text,
    submit,
    create(day: Day, from: string) {
      const end = defaultEnd(day, from) ?? endOptions(day, from)[0].time
      start({ title: '', roomId: day.roomId, date: day.date, start: from, end })
    },
    edit(booking: Booking) {
      const { title = '', roomId, date, start: from, end } = booking
      start({ title, roomId, date, start: from, end }, booking)
    },
    /** A change of the room, the date or a time. The errors of the old choice go away. */
    change(changed: Partial<Values>) {
      for (const [key, value] of Object.entries(changed)) form.setValue(key as keyof Values, value)
      form.clearErrors(['date', 'start', 'end'])
      setProblem(undefined)
    },
    /** The duration stays if it fits (section 2.2). */
    changeStart(day: Day, from: string) {
      const end = defaultEnd(day, from, values) ?? endOptions(day, from)[0].time
      this.change({ start: from, end })
    },
    close: () => leave(open?.opener),
    async deleted() {
      await refresh()
      setToast({ text: `Бронь «${bookingTitle(original!)}» удалена` })
      leave()
    },
  }
}
