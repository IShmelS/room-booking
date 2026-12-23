import type { Office } from '../api/types'
import button from './button.module.css'
import { Chevron } from './Chevron'
import { DatePicker } from './DatePicker'
import { addTo } from './dates'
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
        <div className={styles.group} role="group" aria-labelledby="room-label">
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
        <label htmlFor="date" id="date-label">Дата</label>
        <div className={styles.daynav}>
          <div className={styles.group}>
            <button
              type="button"
              className={styles.arrow}
              aria-label="Предыдущий день"
              disabled={locked}
              onClick={() => onDate(addTo(date, -1, 'day'))}
            >
              <Chevron to="left" />
            </button>
            <DatePicker id="date" labelId="date-label" value={date} today={today} disabled={locked} onChange={onDate} />
            <button
              type="button"
              className={styles.arrow}
              aria-label="Следующий день"
              disabled={locked}
              onClick={() => onDate(addTo(date, 1, 'day'))}
            >
              <Chevron to="right" />
            </button>
          </div>
          <button
            type="button"
            className={`${button.quiet} ${styles.today}`}
            aria-pressed={date === today}
            disabled={locked}
            onClick={() => onDate(today)}
          >
            Сегодня
          </button>
        </div>
      </div>
    </div>
  )
}
