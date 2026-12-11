import { flushSync } from 'react-dom'

export function runWithViewTransition(update: () => void) {
  if (
    !document.startViewTransition ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    update()
    return
  }
  const transition = document.startViewTransition(() => {
    flushSync(update)
  })
  // A skipped/interrupted animation must not produce an unhandled rejection.
  void transition.ready.catch(() => {})
}
