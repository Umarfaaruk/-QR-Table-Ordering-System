// ─────────────────────────────────────────────────────────────
// Browser-local demo store
// ─────────────────────────────────────────────────────────────
// Simulates a real-time Firestore "orders" collection when no Firebase
// project is configured. State lives in localStorage, so every tab of the
// same browser sees the same orders: place one on /menu/table-5 and it
// lands on /kitchen in the other tab. Syncing between *devices* needs
// Firebase.
// ─────────────────────────────────────────────────────────────

import type { NewOrder, Order, OrderItem, OrderStatus } from '../types'
import { DEMO_MENU } from '../data/menuData'
import { readJSON, writeJSON } from '../utils/storage'

type Listener = (orders: Order[]) => void

interface DemoState {
  orders: Order[]
  /** Last issued order number. */
  counter: number
  /** When the last simulated order was created (shared between tabs). */
  lastAutoOrderAt: number
}

export const DEMO_ORDERS_KEY = 'cafespice_demo_orders'
export const AUTO_ORDER_INTERVAL_MS = 30_000

/** Demo data older than this is replaced with a fresh board. */
const STALE_AFTER_MS = 12 * 60 * 60 * 1000
/** Stop simulating orders once the board is this full. */
const MAX_ACTIVE_ORDERS = 12
/** Oldest orders are dropped past this point to keep storage small. */
const MAX_STORED_ORDERS = 200

const TABLE_POOL = ['table-1', 'table-2', 'table-3', 'table-5', 'table-7', 'table-9', 'table-12']

const INSTRUCTIONS_POOL = [
  '',
  '',
  'Extra spicy please 🌶️',
  'No onion, no garlic',
  'Less oil',
  'Make it Jain',
  'Birthday — add a candle 🎂',
]

let listeners: Listener[] = []
let autoTimer: ReturnType<typeof setInterval> | null = null

function pick<T>(pool: readonly T[]): T {
  return pool[Math.floor(Math.random() * pool.length)]
}

function newestFirst(orders: Order[]): Order[] {
  return [...orders].sort((a, b) => b.timestamp - a.timestamp)
}

function pickItems(): OrderItem[] {
  const count = 1 + Math.floor(Math.random() * 3)
  const chosen = new Map<string, OrderItem>()
  for (let i = 0; i < count; i++) {
    const { id, name, price, isVeg } = pick(DEMO_MENU)
    const existing = chosen.get(id)
    if (existing) existing.quantity += 1
    else chosen.set(id, { id, name, price, isVeg, quantity: 1 + Math.floor(Math.random() * 2) })
  }
  return Array.from(chosen.values())
}

/** Append an order to `state`, issuing the next order number. */
function append(state: DemoState, order: Omit<Order, 'id' | 'orderId'>): Order {
  state.counter += 1
  const orderId = `ORD-${String(state.counter).padStart(3, '0')}`
  const created: Order = { ...order, id: orderId, orderId }
  state.orders.push(created)
  return created
}

function appendFakeOrder(state: DemoState, status: OrderStatus = 'pending', ageMins = 0) {
  const items = pickItems()
  const tableId = pick(TABLE_POOL)
  append(state, {
    tableId,
    tableNumber: `Table ${tableId.split('-')[1]}`,
    items,
    totalAmount: items.reduce((sum, it) => sum + it.price * it.quantity, 0),
    status,
    specialInstructions: pick(INSTRUCTIONS_POOL),
    timestamp: Date.now() - ageMins * 60_000,
  })
}

/** A few orders so the kitchen/admin screens aren't empty on first load. */
function seededState(): DemoState {
  const state: DemoState = { orders: [], counter: 0, lastAutoOrderAt: Date.now() }
  appendFakeOrder(state, 'completed', 70)
  appendFakeOrder(state, 'completed', 52)
  appendFakeOrder(state, 'completed', 35)
  appendFakeOrder(state, 'ready', 11)
  appendFakeOrder(state, 'preparing', 6)
  appendFakeOrder(state, 'pending', 1)
  return state
}

function load(): DemoState {
  const stored = readJSON<DemoState>(DEMO_ORDERS_KEY)
  if (stored?.orders?.length) {
    const newest = Math.max(...stored.orders.map((o) => o.timestamp))
    if (Date.now() - newest < STALE_AFTER_MS) return stored
  }
  const fresh = seededState()
  writeJSON(DEMO_ORDERS_KEY, fresh)
  return fresh
}

function save(state: DemoState) {
  state.orders = newestFirst(state.orders).slice(0, MAX_STORED_ORDERS)
  writeJSON(DEMO_ORDERS_KEY, state)
  listeners.forEach((listener) => listener(state.orders))
}

/** Another tab changed the orders. */
function handleStorage(event: StorageEvent) {
  if (event.key !== DEMO_ORDERS_KEY || event.newValue === null) return
  const orders = newestFirst(load().orders)
  listeners.forEach((listener) => listener(orders))
}

function simulateOrder() {
  const state = load()
  // Another open tab may already have produced this interval's order.
  if (Date.now() - state.lastAutoOrderAt < AUTO_ORDER_INTERVAL_MS * 0.9) return
  if (state.orders.filter((o) => o.status !== 'completed').length >= MAX_ACTIVE_ORDERS) return
  appendFakeOrder(state)
  state.lastAutoOrderAt = Date.now()
  save(state)
}

export const demoStore = {
  /**
   * onSnapshot equivalent: calls back immediately, then on every change.
   * While `simulate` is set, a fresh order also drops in every 30 seconds.
   */
  subscribe(listener: Listener, { simulate = false } = {}): () => void {
    if (listeners.length === 0) window.addEventListener('storage', handleStorage)
    listeners.push(listener)
    listener(newestFirst(load().orders))
    if (simulate && !autoTimer) autoTimer = setInterval(simulateOrder, AUTO_ORDER_INTERVAL_MS)

    return () => {
      listeners = listeners.filter((l) => l !== listener)
      if (listeners.length > 0) return
      window.removeEventListener('storage', handleStorage)
      if (autoTimer) clearInterval(autoTimer)
      autoTimer = null
    }
  },

  addOrder(input: NewOrder): Order {
    const state = load()
    const order = append(state, { ...input, status: 'pending', timestamp: Date.now() })
    save(state)
    return order
  },

  updateStatus(id: string, status: OrderStatus) {
    const state = load()
    state.orders = state.orders.map((o) => (o.id === id ? { ...o, status } : o))
    save(state)
  },

  reset() {
    save(seededState())
  },
}
