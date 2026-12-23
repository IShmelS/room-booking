import { setInstant } from '../clock'
import { saveBookings } from './db'
import { seedBookings } from './seed'

/** Scenarios of the dev/QA panel. They are in sessionStorage, so that they also work on the load after a reload. */
export type Failure = 500 | 'network'

export type Controls = {
  /** The answer to the next save or delete. It applies once. */
  write: 'conflict' | Failure | null
  /** The answer to the next list or offices request. It applies once. */
  read: Failure | null
  /** Response delay in milliseconds. */
  delay: number
}

const KEY = 'room-booking:controls'
const defaults: Controls = { write: null, read: null, delay: import.meta.env.MODE === 'test' ? 0 : 400 }

export function getControls(): Controls {
  return { ...defaults, ...JSON.parse(globalThis.sessionStorage?.getItem(KEY) ?? '{}') }
}

export function setControls(changes: Partial<Controls>): void {
  sessionStorage.setItem(KEY, JSON.stringify({ ...getControls(), ...changes }))
}

/** For the mock server: returns the scenario and clears it. */
export function takeScenario<K extends 'read' | 'write'>(kind: K): Controls[K] {
  const scenario = getControls()[kind]
  if (scenario) setControls({ [kind]: null })
  return scenario
}

/** Seed bookings, default controls, real time. */
export function resetData(): void {
  saveBookings(seedBookings())
  sessionStorage.removeItem(KEY)
  setInstant(null)
}
