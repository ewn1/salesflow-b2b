import { useCallback, useSyncExternalStore } from 'react'

const canAsk = () => typeof window.matchMedia === 'function'

// True while the CSS media query matches, e.g. '(max-width: 40rem)'.
// useSyncExternalStore is React's way to read something that lives outside
// React (here, the window size) and re-render when it changes.
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!canAsk()) return () => {}
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    [query],
  )

  return useSyncExternalStore(
    subscribe,
    () => canAsk() && window.matchMedia(query).matches,
  )
}
