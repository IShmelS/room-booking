import { useQuery } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { getOffices } from './api/client'
import styles from './App.module.css'
import { readDraft, type Draft } from './components/draft'
import { Schedule } from './components/Schedule'
import { Failure, Loading } from './components/Status'
import { officeNow } from './domain/time'
import { useInstant } from './useInstant'

/** "UTC+4": the offset of the time zone at this instant. */
const utcOffset = (instant: Date, timeZone: string) =>
  new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'shortOffset' })
    .formatToParts(instant)
    .find((part) => part.type === 'timeZoneName')!
    .value.replace('GMT', 'UTC')

export function App() {
  const offices = useQuery({ queryKey: ['offices'], queryFn: getOffices })
  // No id: the first office, and the first room of the office.
  const [place, setPlace] = useState<{ officeId?: string; roomId?: string }>({})
  const instant = useInstant()
  // Read once, when the offices are there to check it. A draft has priority over the first screen.
  const [restored, setRestored] = useState<{ draft?: Draft }>()
  if (offices.data && !restored) {
    const draft = readDraft(offices.data)
    setRestored({ draft })
    if (draft) setPlace({ officeId: draft.officeId, roomId: draft.values.roomId })
  }
  const heading = useRef<HTMLHeadingElement>(null)

  const office = offices.data?.find((o) => o.id === place.officeId) ?? offices.data?.[0]
  const now = office && officeNow(instant, office)
  const retry = () => {
    heading.current?.focus() // the button goes away
    void offices.refetch()
  }

  return (
    <main className={styles.app}>
      <div className={styles.top}>
        <h1 ref={heading} tabIndex={-1}>
          Бронирование переговорных
        </h1>
        {office && now && (
          <p className={styles.clock}>
            Время офиса {now.time}, {utcOffset(instant, office.timeZone)}
          </p>
        )}
      </div>
      {office && now ? (
        <Schedule
          offices={offices.data!}
          office={office}
          room={office.rooms.find((r) => r.id === place.roomId) ?? office.rooms[0]}
          now={now}
          draft={restored?.draft}
          onOffice={(officeId) => setPlace({ officeId })}
          onRoom={(roomId) => setPlace({ officeId: office.id, roomId })}
        />
      ) : offices.isError ? (
        <Failure title="Не удалось загрузить офисы" onRetry={retry}>
          Без них нельзя показать расписание. Проверьте соединение и попробуйте ещё раз.
        </Failure>
      ) : (
        <Loading label="Загружаем офисы…" />
      )}
    </main>
  )
}
