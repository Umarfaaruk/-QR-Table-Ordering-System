// ─────────────────────────────────────────────────────────────
// Order service — abstracts Firestore vs. demo store
// ─────────────────────────────────────────────────────────────

import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
  type DocumentData,
  type Timestamp,
} from 'firebase/firestore'
import { db } from './config'
import { demoStore } from './demoStore'
import { createOrderCode } from '../utils/orderCode'
import type { NewOrder, Order, OrderStatus } from '../types'

const ORDERS = 'orders'

/** Normalise a Firestore document into our `Order` shape. */
function fromDoc(id: string, data: DocumentData): Order {
  // Null for a moment on the device that wrote it, until the server responds.
  const timestamp = data.timestamp as Timestamp | null
  return {
    id,
    orderId: data.orderId ?? id,
    tableId: data.tableId ?? '',
    tableNumber: data.tableNumber ?? '',
    items: data.items ?? [],
    totalAmount: data.totalAmount ?? 0,
    status: data.status ?? 'pending',
    specialInstructions: data.specialInstructions ?? '',
    timestamp: timestamp?.toMillis() ?? Date.now(),
  }
}

/** Place a new order. Returns the created order. */
export async function placeOrder(input: NewOrder): Promise<Order> {
  if (!db) return demoStore.addOrder(input)

  const order = { ...input, orderId: createOrderCode(), status: 'pending' as const }
  const ref = await addDoc(collection(db, ORDERS), { ...order, timestamp: serverTimestamp() })
  return { ...order, id: ref.id, timestamp: Date.now() }
}

interface SubscribeOptions {
  /** Only orders placed after this time (epoch millis). */
  since?: number
  /** Demo mode only: keep dropping in simulated orders. */
  simulate?: boolean
}

/** Subscribe to live order updates (newest first). Returns an unsubscribe fn. */
export function subscribeToOrders(
  onOrders: (orders: Order[]) => void,
  onError: (error: Error) => void,
  { since = 0, simulate = false }: SubscribeOptions = {},
): () => void {
  if (!db) {
    return demoStore.subscribe((orders) => onOrders(orders.filter((o) => o.timestamp >= since)), {
      simulate,
    })
  }

  return onSnapshot(
    query(
      collection(db, ORDERS),
      where('timestamp', '>=', new Date(since)),
      orderBy('timestamp', 'desc'),
    ),
    (snap) => onOrders(snap.docs.map((d) => fromDoc(d.id, d.data()))),
    onError,
  )
}

/** Follow a single order, so a guest can watch its status. */
export function subscribeToOrder(id: string, onOrder: (order: Order) => void): () => void {
  if (!db) {
    return demoStore.subscribe((orders) => {
      const order = orders.find((o) => o.id === id)
      if (order) onOrder(order)
    })
  }

  return onSnapshot(
    doc(db, ORDERS, id),
    (snap) => {
      const data = snap.data()
      if (data) onOrder(fromDoc(snap.id, data))
    },
    (error) => console.error('Order status updates stopped:', error),
  )
}

/** Update an order's status. */
export async function updateOrderStatus(id: string, status: OrderStatus): Promise<void> {
  if (!db) {
    demoStore.updateStatus(id, status)
    return
  }
  await updateDoc(doc(db, ORDERS, id), { status })
}
