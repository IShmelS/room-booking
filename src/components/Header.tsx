import type { Office } from '../api/types'
import button from './button.module.css'
import { DateInput } from './DateInput'
import fields from './field.module.css'
import styles from './Header.module.css'

type Props = {
  offices: Office[]
  office: Office
  roomId: string
  date: string
  today: string
  /** A form is open. */
  locked?: boolean
  onOffice: (officeId: string) => void
  onRoom: (roomId: string) => void
  onDate: (date: string) => void
}

const shift = (date: string, days: number) => {
  const day = new Date(date)
  day.setUTCDate(day.getUTCDate() + days)
  return day.toISOString().slice(0, 10)
}

export function Header({ offices, office, roomId, date, today, locked, onOffice, onRoom, onDate }: Props) {
  return (
    <div className={styles.controls}>
      <div className={fields.field}>
        <label htmlFor="office">Офис</label>
        <select id="office" value={office.id} disabled={locked} onChange={(e) => onOffice(e.target.value)}>
          {offices.map((o) => (
            <option key={o.id} value={o.id}>
              {o.name}
            </option>
          ))}
        </select>
      </div>
      <div className={fields.field}>
        <span className={styles.legend} id="room-label">
          Комната
        </span>
        <div className={styles.plates} role="group" aria-labelledby="room-label">
          {office.rooms.map((room) => (
            <button
              key={room.id}
              type="button"
              className={styles.plate}
              aria-pressed={room.id === roomId}
              disabled={locked}
              onClick={() => onRoom(room.id)}
            >
              {room.name}
            </button>
          ))}
        </div>
      </div>
      <div className={fields.field}>
        <label htmlFor="date">Дата</label>
        <div className={styles.daynav}>
          <button
            type="button"
            className={`${button.btn} ${styles.arrow}`}
            aria-label="Предыдущий день"
            disabled={locked}
            onClick={() => onDate(shift(date, -1))}
          >
            ‹
          </button>
          <DateInput id="date" value={date} disabled={locked} onChange={onDate} />
          <button
            type="button"
            className={`${button.btn} ${styles.arrow}`}
            aria-label="Следующий день"
            disabled={locked}
            onClick={() => onDate(shift(date, 1))}
          >
            ›
          </button>
          <button type="button" className={button.btn} disabled={locked} onClick={() => onDate(today)}>
            Сегодня
          </button>
        </div>
      </div>
    </div>
  )
}
