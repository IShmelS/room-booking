import { createRoot } from 'react-dom/client'
import { DevPanel, RESET_DONE } from './DevPanel'

export function mountDevPanel(): void {
  const resetDone = sessionStorage.getItem(RESET_DONE) !== null
  sessionStorage.removeItem(RESET_DONE) // The toast shows one time.
  createRoot(document.body.appendChild(document.createElement('div'))).render(<DevPanel resetDone={resetDone} />)
}
