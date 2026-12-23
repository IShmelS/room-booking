import { useEffect, useState, useSyncExternalStore, type SubmitEvent } from 'react'
import { currentInstant, onClockChange, setInstant } from '../clock'
import { officeNow } from '../domain/time'
import { getControls, onControlsChange, resetData, setControls, type Controls } from '../mocks/controls'
import { offices } from '../mocks/seed'
import button from '../components/button.module.css'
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
  Object.keys(sessionStorage)
    .filter((key) => key.startsWith('room-booking:'))
    .forEach((key) => sessionStorage.removeItem(key))
  sessionStorage.setItem(RESET_DONE, '1')
  location.reload()
}

const toFailure = (value: string) => (value === '500' ? 500 : value || null)

export function DevPanel({ resetDone }: { resetDone: boolean }) {
  // A string snapshot: getControls() gives a new object each time.
  const controls = JSON.parse(useSyncExternalStore(onControlsChange, () => JSON.stringify(getControls()))) as Controls
  const moved = useSyncExternalStore(onClockChange, isMoved)
  const [when, setWhen] = useState(movedTime)
  const [toast, setToast] = useState('')

  useEffect(() => {
    if (!resetDone) return
    // The status region must be in the page before the text, so that a screen reader reads it.
    const show = setTimeout(() => setToast('Данные сброшены'), 100)
    const hide = setTimeout(() => setToast(''), 3500)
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
  }

  return (
    <>
      <details className={styles.dev}>
        <summary>Панель разработчика и QA</summary>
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
              <input type="datetime-local" required value={when} onChange={(e) => setWhen(e.target.value)} />
            </label>
            <button className={button.btn}>Установить время</button>
            <button className={button.btn} type="button" disabled={!moved} onClick={realTime}>
              Вернуть реальное время
            </button>
          </form>
          <button className={button.btn} type="button" onClick={reset}>
            Сбросить данные
          </button>
        </div>
      </details>
      <div className={styles.toast} role="status">
        {toast}
      </div>
    </>
  )
}
