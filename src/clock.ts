const KEY = 'room-booking:clock-offset'
const listeners = new Set<() => void>()

/** The one clock of the app: the UI and the mock server read it. The dev/QA panel can move it. */
export function currentInstant(): Date {
  return new Date(Date.now() + (Number(globalThis.sessionStorage?.getItem(KEY)) || 0))
}

/** `null` brings back the real time. */
export function setInstant(instant: Date | null): void {
  if (instant && Number.isNaN(instant.getTime())) return
  if (instant) sessionStorage.setItem(KEY, String(instant.getTime() - Date.now()))
  else sessionStorage.removeItem(KEY)
  listeners.forEach((listener) => listener())
}

export function onClockChange(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
