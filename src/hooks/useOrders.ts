import { useEffect, useEffectEvent, useState } from 'react'
import { subscribeToOrders } from '../firebase/orderService'
import type { Order } from '../types'

interface UseOrdersOptions {
  /** Only include orders from the last N milliseconds. */
  maxAgeMs?: number
  /** Demo mode only: keep dropping in simulated orders. */
  simulate?: boolean
  /** Called for each order that arrives after the initial load. */
  onNewOrder?: (order: Order) => void
}

interface UseOrdersResult {
  orders: Order[]
  loading: boolean
  error: string | null
}

/** Subscribes to the live orders feed (newest first). */
export function useOrders({
  maxAgeMs,
  simulate = false,
  onNewOrder,
}: UseOrdersOptions = {}): UseOrdersResult {
  const [orders, setOrders] = useState<Order[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const notify = useEffectEvent((order: Order) => onNewOrder?.(order))

  useEffect(() => {
    let knownIds: Set<string> | null = null

    return subscribeToOrders(
      (next) => {
        if (knownIds) {
          const known = knownIds
          next.filter((o) => !known.has(o.id)).forEach((o) => notify(o))
        }
        knownIds = new Set(next.map((o) => o.id))
        setOrders(next)
        setError(null)
        setLoading(false)
      },
      (err) => {
        console.error('Orders feed stopped:', err)
        setError('Could not load orders. Check your connection and that this account has staff access.')
        setLoading(false)
      },
      { since: maxAgeMs ? Date.now() - maxAgeMs : 0, simulate },
    )
  }, [maxAgeMs, simulate])

  return { orders, loading, error }
}
