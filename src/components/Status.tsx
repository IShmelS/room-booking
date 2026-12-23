import type { ReactNode } from 'react'
import button from './button.module.css'
import styles from './Status.module.css'

export function Loading({ label }: { label: string }) {
  return (
    <div aria-busy="true">
      <p role="status">{label}</p>
      <div className={styles.skel} aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>
    </div>
  )
}

export function Failure({ title, onRetry, children }: { title: string; onRetry: () => void; children: ReactNode }) {
  return (
    <div className={styles.fail} role="alert">
      <strong>{title}</strong>
      {children}
      <br />
      <button type="button" className={button.btn} onClick={onRetry}>
        Повторить
      </button>
    </div>
  )
}
