import { setInstant } from '../clock'
import { saveBookings } from './db'
import { seedBookings } from './seed'

/** Scenarios of the dev/QA panel. They are in sessionStorage, so that they also work on the load after a reload. */
export type Failure = 500 | 'network'

export type Controls = {
  /** The answer to the next save or delete, once. 'conflict' stays until a save gets a competitor. */
  write: 'conflict' | Failure | null
  /** The answer to the next list or offices request. It applies once. */
  read: Failure | null
  /** Response delay in milliseconds. */
  delay: number
}

const KEY = 'room-booking:controls'
const listeners = new Set<() => void>()
const defaults: Controls = { write: null, read: null, delay: import.meta.env.MODE === 'test' ? 0 : 400 }

export function getControls(): Controls {
  try {
    return { ...defaults, ...JSON.parse(globalThis.sessionStorage?.getItem(KEY) ?? '{}') }
  } catch {
    return { ...defaults } // Corrupt.
  }
}

export function setControls(changes: Partial<Controls>): void {
  sessionStorage.setItem(KEY, JSON.stringify({ ...getControls(), ...changes }))
  listeners.forEach((listener) => listener())
}

export function onControlsChange(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** For the mock server: returns a 500 or network scenario and clears it. 'conflict' stays. */
export function takeFailure(kind: 'read' | 'write'): Failure | null {
  const scenario = getControls()[kind]
  if (!scenario || scenario === 'conflict') return null
  setControls({ [kind]: null })
  return scenario
}

/** The mock server compares it after the delay, so that an old save does not write into the reset data. */
export let resetCount = 0

/** Seed bookings, default controls, real time. */
export function resetData(): void {
  resetCount++
  saveBookings(seedBookings())
  sessionStorage.removeItem(KEY)
  listeners.forEach((listener) => listener())
  setInstant(null)
}
