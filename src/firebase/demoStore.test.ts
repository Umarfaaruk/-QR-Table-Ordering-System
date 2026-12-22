import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AUTO_ORDER_INTERVAL_MS, DEMO_ORDERS_KEY, demoStore } from './demoStore'
import type { NewOrder, Order } from '../types'

const order: NewOrder = {
  tableId: 'table-5',
  tableNumber: 'Table 5',
  items: [{ id: 'kulfi', name: 'Kulfi', price: 99, quantity: 2, isVeg: true }],
  totalAmount: 198,
  specialInstructions: '',
}

/** Replays what a browser does here when another tab writes to storage. */
function writeFromAnotherTab(mutate: (orders: Order[]) => void) {
  const state = JSON.parse(localStorage.getItem(DEMO_ORDERS_KEY)!)
  mutate(state.orders)
  const newValue = JSON.stringify(state)
  localStorage.setItem(DEMO_ORDERS_KEY, newValue)
  window.dispatchEvent(new StorageEvent('storage', { key: DEMO_ORDERS_KEY, newValue }))
}

describe('demoStore', () => {
  let stop = () => {}

  beforeEach(() => {
    vi.useFakeTimers()
    localStorage.clear()
  })
  afterEach(() => {
    stop()
    vi.useRealTimers()
  })

  it('delivers a placed order to subscribers and persists it', () => {
    const listener = vi.fn()
    stop = demoStore.subscribe(listener)
    const placed = demoStore.addOrder(order)

    expect(listener.mock.lastCall![0][0]).toEqual(placed)
    expect(localStorage.getItem(DEMO_ORDERS_KEY)).toContain(placed.id)
  })

  it('picks up changes made in another tab', () => {
    const placed = demoStore.addOrder(order)
    const listener = vi.fn()
    stop = demoStore.subscribe(listener)
    writeFromAnotherTab((orders) => {
      orders.find((o) => o.id === placed.id)!.status = 'ready'
    })

    const seen: Order[] = listener.mock.lastCall![0]
    expect(seen.find((o) => o.id === placed.id)?.status).toBe('ready')
  })

  it('advances an order without touching the others', () => {
    const placed = demoStore.addOrder(order)
    const listener = vi.fn()
    stop = demoStore.subscribe(listener)
    const before: Order[] = listener.mock.lastCall![0]
    demoStore.updateStatus(placed.id, 'preparing')

    const after: Order[] = listener.mock.lastCall![0]
    expect(after).toEqual(before.map((o) => (o.id === placed.id ? { ...o, status: 'preparing' } : o)))
  })

  it('simulates orders only when asked, and stops on a full board', () => {
    const listener = vi.fn()
    stop = demoStore.subscribe(listener)
    vi.advanceTimersByTime(AUTO_ORDER_INTERVAL_MS * 3)
    expect(listener).toHaveBeenCalledTimes(1)
    stop()

    stop = demoStore.subscribe(listener, { simulate: true })
    vi.advanceTimersByTime(AUTO_ORDER_INTERVAL_MS * 50)
    const orders: Order[] = listener.mock.lastCall![0]
    expect(orders.filter((o) => o.status !== 'completed')).toHaveLength(12)
  })

  it('starts a fresh board when stored orders are stale', () => {
    const placed = demoStore.addOrder(order)
    vi.advanceTimersByTime(13 * 60 * 60 * 1000)
    const listener = vi.fn()
    stop = demoStore.subscribe(listener)

    const orders: Order[] = listener.mock.lastCall![0]
    expect(orders).toHaveLength(6)
    expect(orders.some((o) => o.timestamp === placed.timestamp)).toBe(false)
  })
})
