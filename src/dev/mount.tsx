import { createRoot } from 'react-dom/client'
import { DevPanel, RESET_DONE } from './DevPanel'
import styles from './DevPanel.module.css'

export function mountDevPanel(): void {
  const resetDone = sessionStorage.getItem(RESET_DONE) !== null
  sessionStorage.removeItem(RESET_DONE) // The toast shows one time.
  const host = document.body.appendChild(document.createElement('div'))
  host.className = styles.host // sticky: the host must be a child of the body
  createRoot(host).render(<DevPanel resetDone={resetDone} />)
}
