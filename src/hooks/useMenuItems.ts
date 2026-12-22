import { useCallback, useEffect, useState } from 'react'
import { fetchMenuItems } from '../firebase/menuService'
import type { MenuItem } from '../types'

interface UseMenuItemsResult {
  items: MenuItem[]
  /** True until the first load settles; refreshes keep the current items. */
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
}

/** Loads the menu (from Firestore or demo data) with loading + error state. */
export function useMenuItems(): UseMenuItemsResult {
  const [items, setItems] = useState<MenuItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      setItems(await fetchMenuItems())
      setError(null)
    } catch (err) {
      console.error('Menu failed to load:', err)
      setError('Could not load the menu. Check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is only set after the fetch settles
    void refresh()
  }, [refresh])

  return { items, loading, error, refresh }
}
