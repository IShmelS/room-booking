import { useEffect, useRef, useState, useSyncExternalStore, type SubmitEvent } from 'react'
import { currentInstant, onClockChange, setInstant } from '../clock'
import { BOOKINGS_CHANNEL } from '../components/useBookingForm'
import { officeNow } from '../domain/time'
import { getControls, onControlsChange, resetData, setControls, type Controls } from '../mocks/controls'
import { offices } from '../mocks/seed'
import { useInstant } from '../useInstant'
import styles from './DevPanel.module.css'

export const RESET_DONE = 'room-booking:reset-done'

/** Both offices of the mock are in UTC+4. */
const OFFICE_OFFSET = '+04:00'

const isMoved = () => Math.abs(currentInstant().getTime() - Date.now()) > 1000

/** The office date and time for the input, if the clock is moved. */
function movedTime(): string {
  if (!isMoved()) return ''
  const now = officeNow(currentInstant(), offices[0])
  return `${now.date}T${now.time}`
}

/** All `room-booking:` keys of the session go: the controls, the clock and the draft. The reload closes the form. */
function reset() {
  resetData()
  new BroadcastChannel(BOOKINGS_CHANNEL).postMessage(null) // the other tabs load the seed
  Object.keys(sessionStorage)
    .filter((key) => key.startsWith('room-booking:'))
    .forEach((key) => sessionStorage.removeItem(key))
  sessionStorage.setItem(RESET_DONE, '1')
  // This page still runs until the reload: an aborted save would write the draft again.
  Storage.prototype.setItem = () => {}
  location.reload()
}

const toFailure = (value: string) => (value === '500' ? 500 : value || null)

const SCENARIO = { conflict: '409', 500: '500', network: 'нет сети' }

/** What the closed bar shows: each setting that is not the default. */
function activeSettings({ write, read, delay }: Controls, moved: boolean, instant: Date): string[] {
  const now = officeNow(instant, offices[0])
  const today = officeNow(new Date(), offices[0]).date
  const day = now.date === today ? '' : `${now.date.slice(8)}.${now.date.slice(5, 7)} `
  return [
    write && `${SCENARIO[write]} на сохранение`,
    read && `${SCENARIO[read]} на загрузку`,
    delay !== 400 && `${delay / 1000} с`,
    moved && `время ${day}${now.time}`,
  ].filter((text) => typeof text === 'string')
}

/**
 * `--dev-bar` is the height of the panel, open or closed: the toasts stay above it.
 * The scroll padding keeps the focused element of the app out from behind the panel.
 */
function useBarHeight() {
  const ref = useRef<HTMLDetailsElement>(null)
  useEffect(() => {
    const panel = ref.current!
    const root = document.documentElement.style
    const observer = new ResizeObserver(() => {
      root.setProperty('--dev-bar', `${panel.offsetHeight}px`)
      root.scrollPaddingBottom = `${panel.offsetHeight + 8}px`
    })
    observer.observe(panel)
    return () => observer.disconnect()
  }, [])
  return ref
}

export function DevPanel({ resetDone }: { resetDone: boolean }) {
  // A string snapshot: getControls() gives a new object each time.
  const controls = JSON.parse(useSyncExternalStore(onControlsChange, () => JSON.stringify(getControls()))) as Controls
  const moved = useSyncExternalStore(onClockChange, isMoved)
  const [when, setWhen] = useState(movedTime)
  const [toast, setToast] = useState('')
  const instant = useInstant()
  const panelRef = useBarHeight()
  const timeField = useRef<HTMLInputElement>(null)
  const active = activeSettings(controls, moved, instant)

  useEffect(() => {
    if (!resetDone) return
    // The status region must be in the page before the text, so that a screen reader reads it.
    const show = setTimeout(() => setToast('Данные сброшены'), 100)
    const hide = setTimeout(() => setToast(''), 6000)
    return () => {
      clearTimeout(show)
      clearTimeout(hide)
    }
  }, [resetDone])

  const applyTime = (event: SubmitEvent) => {
    event.preventDefault()
    setInstant(new Date(when + OFFICE_OFFSET))
  }
  const realTime = () => {
    setInstant(null)
    setWhen('')
    timeField.current?.focus() // the button becomes disabled
  }

  return (
    <>
      <details ref={panelRef} className={styles.dev}>
        <summary className={active.length ? styles.active : undefined}>
          <span className={styles.badge}>DEV</span>
          <span className={styles.title}>Панель разработчика и QA</span>
          <span className={styles.status}>{active.join(' · ') || 'всё как обычно'}</span>
        </summary>
        <div className={styles.grid}>
          <label className={styles.field}>
            Ответ на сохранение или удаление
            <select
              value={controls.write ?? ''}
              onChange={(e) => setControls({ write: toFailure(e.target.value) as Controls['write'] })}
            >
              <option value="">Обычный</option>
              <option value="conflict">409, время заняли</option>
              <option value="500">500, ошибка сервера</option>
              <option value="network">Нет сети</option>
            </select>
          </label>
          <label className={styles.field}>
            Ответ на следующую загрузку
            <select
              value={controls.read ?? ''}
              onChange={(e) => setControls({ read: toFailure(e.target.value) as Controls['read'] })}
            >
              <option value="">Обычный</option>
              <option value="500">500, ошибка сервера</option>
              <option value="network">Нет сети</option>
            </select>
          </label>
          <label className={styles.field}>
            Задержка ответа
            <select value={controls.delay} onChange={(e) => setControls({ delay: Number(e.target.value) })}>
              <option value="400">400 мс</option>
              <option value="3000">3 с</option>
            </select>
          </label>
          <form className={styles.time} onSubmit={applyTime}>
            <label className={styles.field}>
              Сейчас, время офиса
              {/* min and max stop a half-typed year such as 0002 */}
              <input
                ref={timeField}
                type="datetime-local"
                required
                min="2000-01-01T00:00"
                max="2099-12-31T23:59"
                value={when}
                onChange={(e) => setWhen(e.target.value)}
              />
            </label>
            <button>Установить время</button>
            <button type="button" disabled={!moved} onClick={realTime}>
              Вернуть реальное время
            </button>
            <button type="button" className={styles.reset} onClick={reset}>
              Сбросить данные
            </button>
          </form>
        </div>
      </details>
      <div className={styles.toast} role="status">
        {toast}
      </div>
    </>
  )
}
