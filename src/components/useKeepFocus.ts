import { useCallback, type RefObject } from 'react'

/** A ref for a button that can go away: if it has the focus then, the heading takes it. */
export const useKeepFocus = (heading: RefObject<HTMLElement | null>) =>
  // React runs the cleanup before it removes the node. It must be stable, or it runs on each render.
  useCallback(
    (node: HTMLElement | null) => () => {
      if (node === document.activeElement) heading.current?.focus()
    },
    [heading],
  )
