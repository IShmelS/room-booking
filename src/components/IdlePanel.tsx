import type { RefObject } from 'react'
import button from './button.module.css'
import { Icon } from './Icon'
import styles from './Schedule.module.css'
import { useKeepFocus } from './useKeepFocus'

type Props = {
  past: boolean
  /** The first free start of the day, if there is one. */
  free?: string
  editable: boolean
  heading: RefObject<HTMLElement | null>
  onSlot: (start: string) => void
}

export function IdlePanel({ past, free, editable, heading, onSlot }: Props) {
  const keepFocus = useKeepFocus(heading)
  if (past) return <p>Выберите сегодня или дату позже, чтобы забронировать.</p>
  const edit = editable ? ' Чтобы изменить бронь, нажмите на неё.' : ''
  if (!free) return <p>Свободного времени в этот день нет. Выберите другую дату или комнату.{edit}</p>
  return (
    <div className={styles.idle}>
      <p>
        Нажмите свободное время на шкале или начните с ближайшего: {free}.{edit}
      </p>
      <button ref={keepFocus} type="button" className={button.main} data-k="new" onClick={() => onSlot(free)}>
        <Icon name="book" />
        Забронировать
      </button>
    </div>
  )
}
