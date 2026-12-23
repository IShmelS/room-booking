import { useSyncExternalStore } from 'react'
import { currentInstant, onClockChange } from './clock'

function subscribe(changed: () => void) {
  const timer = setInterval(changed, 1000)
  document.addEventListener('visibilitychange', changed)
  const off = onClockChange(changed)
  return () => {
    clearInterval(timer)
    document.removeEventListener('visibilitychange', changed)
    off()
  }
}

const minute = () => Math.floor(currentInstant().getTime() / 60_000)

/** The current instant of the app clock, to the minute. A component renders again only when the minute changes. */
export const useInstant = () => new Date(useSyncExternalStore(subscribe, minute) * 60_000)
