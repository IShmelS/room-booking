import { useRef, useState, type KeyboardEvent } from 'react'
import { flushSync } from 'react-dom'
import button from './button.module.css'
import styles from './DatePicker.module.css'
import { addTo, dateText, dayAndMonth, fullDate, monthAndYear, weekday } from './dates'
import { Icon } from './Icon'

const WEEKDAYS = [
  ['пн', 'понедельник'],
  ['вт', 'вторник'],
  ['ср', 'среда'],
  ['чт', 'четверг'],
  ['пт', 'пятница'],
  ['сб', 'суббота'],
  ['вс', 'воскресенье'],
]

type Props = {
  id: string
  /** The id of the visible label. The name of the button is this label and the date. */
  labelId: string
  value: string
  /** The office date. */
  today: string
  /** Earlier dates are disabled. */
  min?: string
  disabled?: boolean
  onChange: (date: string) => void
  'aria-invalid'?: boolean
  'aria-describedby'?: string
}

/** A button with the date, and a month calendar in a native popover (Escape, click outside and focus return are native). */
export function DatePicker({ id, labelId, value, today, min = '', disabled, onChange, ...aria }: Props) {
  const calendar = useRef<HTMLDivElement>(null)
  const allowed = (date: string) => (date < min ? min : date)
  // The day that the keyboard is on. Its month shows. It is empty while the calendar is closed.
  const [cursor, setCursor] = useState<string>()
  const current = cursor ?? allowed(value)

  const month = current.slice(0, 7)
  const first = `${month}-01`
  const monday = addTo(first, -weekday(first), 'day')
  const noPrevious = first <= min

  const focusDay = (date: string) => {
    flushSync(() => setCursor(allowed(date)))
    calendar.current!.querySelector<HTMLElement>('[tabindex="0"]')!.focus()
  }

  const pick = (date: string) => {
    calendar.current!.hidePopover()
    if (date !== value) onChange(date)
  }

  const onGridKey = (e: KeyboardEvent) => {
    const day = weekday(current)
    const next = {
      ArrowLeft: () => addTo(current, -1, 'day'),
      ArrowRight: () => addTo(current, 1, 'day'),
      ArrowUp: () => addTo(current, -7, 'day'),
      ArrowDown: () => addTo(current, 7, 'day'),
      Home: () => addTo(current, -day, 'day'),
      End: () => addTo(current, 6 - day, 'day'),
      PageUp: () => addTo(current, -1, 'month'),
      PageDown: () => addTo(current, 1, 'month'),
    }[e.key]
    if (!next) return
    e.preventDefault()
    focusDay(next())
  }

  // Tab stays in the dialog.
  const onTab = (e: KeyboardEvent) => {
    if (e.key !== 'Tab') return
    const stops = calendar.current!.querySelectorAll<HTMLElement>('button:not([tabindex="-1"])')
    const [from, to] = e.shiftKey ? [stops[0], stops[stops.length - 1]] : [stops[stops.length - 1], stops[0]]
    if (document.activeElement !== from) return
    e.preventDefault()
    to.focus()
  }

  return (
    <>
      <button
        {...aria}
        type="button"
        id={id}
        className={styles.trigger}
        style={{ anchorName: `--${id}` }}
        aria-labelledby={`${labelId} ${id}`}
        aria-haspopup="dialog"
        disabled={disabled}
        popoverTarget={`${id}-calendar`}
      >
        <Icon name="calendar" />
        {dateText(value, today)}
      </button>
      <div
        ref={calendar}
        id={`${id}-calendar`}
        className={styles.calendar}
        style={{ positionAnchor: `--${id}` }}
        popover="auto"
        role="dialog"
        aria-modal="true"
        aria-label="Выбор даты"
        // Not `current`: a close and a fast open give one event, and the cursor is still the old one.
        onToggle={(e) => (e.newState === 'open' ? focusDay(value) : setCursor(undefined))}
        onKeyDown={onTab}
      >
        <div className={styles.head}>
          <button
            type="button"
            className={styles.step}
            aria-label="Предыдущий месяц"
            aria-disabled={noPrevious}
            onClick={() => !noPrevious && setCursor(allowed(addTo(current, -1, 'month')))}
          >
            <Icon name="left" />
          </button>
          <div className={styles.month} id={`${id}-month`} aria-live="polite">
            {monthAndYear(current)}
          </div>
          <button
            type="button"
            className={styles.step}
            aria-label="Следующий месяц"
            onClick={() => setCursor(addTo(current, 1, 'month'))}
          >
            <Icon name="right" />
          </button>
        </div>
        <table className={styles.grid} role="grid" aria-labelledby={`${id}-month`} onKeyDown={onGridKey}>
          <thead>
            <tr>
              {WEEKDAYS.map(([short, long]) => (
                <th key={short} scope="col" abbr={long}>
                  {short}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {/* Always 6 weeks: the height stays the same, and the next week shows at the end of a month. */}
            {[0, 1, 2, 3, 4, 5].map((week) => (
              <tr key={week}>
                {WEEKDAYS.map(([key], day) => {
                  const date = addTo(monday, week * 7 + day, 'day')
                  return (
                    <td key={key} role="none">
                      <button
                        type="button"
                        role="gridcell"
                        className={date.startsWith(month) ? styles.date : `${styles.date} ${styles.outside}`}
                        tabIndex={date === current ? 0 : -1}
                        aria-label={fullDate(date)}
                        aria-selected={date === value}
                        aria-current={date === today ? 'date' : undefined}
                        disabled={date < min}
                        onClick={() => pick(date)}
                      >
                        {Number(date.slice(8))}
                      </button>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <button type="button" className={`${button.quiet} ${styles.today}`} onClick={() => pick(today)}>
          Сегодня, {dayAndMonth(today)}
        </button>
      </div>
    </>
  )
}
