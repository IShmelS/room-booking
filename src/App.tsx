import { useQuery } from '@tanstack/react-query'
import { getOffices } from './api/client'

export function App() {
  const offices = useQuery({ queryKey: ['offices'], queryFn: getOffices })

  return (
    <main>
      <h1>Бронирование переговорных</h1>
      {offices.isPending && <p role="status">Загрузка офисов…</p>}
      {offices.isError && <p role="alert">Не удалось загрузить офисы.</p>}
      {offices.data?.map((office) => (
        <section key={office.id}>
          <h2>Офис «{office.name}»</h2>
          <ul>
            {office.rooms.map((room) => (
              <li key={room.id}>{room.name}</li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  )
}
