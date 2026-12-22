import { useEffect, useEffectEvent } from 'react'

/** Calls `onEscape` when Escape is pressed while `enabled`. */
export function useEscapeKey(onEscape: () => void, enabled: boolean) {
  const handleKey = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === 'Escape') onEscape()
  })

  useEffect(() => {
    if (!enabled) return
    const listener = (event: KeyboardEvent) => handleKey(event)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [enabled])
}
