import { useEffect, useMemo, useRef, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { ShoppingBag, ArrowLeft, CheckCircle2, ChefHat, Clock, Star } from 'lucide-react'
import { CATEGORIES, type Category, type MenuItem, type CartItem, type Order, type OrderStatus } from '../types'
import { useMenuItems } from '../hooks/useMenuItems'
import { placeOrder, subscribeToOrder } from '../firebase/orderService'
import { formatINR } from '../utils/format'
import { isValidTableId, tableLabel } from '../utils/table'
import MenuCard from '../components/MenuCard'
import CartDrawer from '../components/CartDrawer'
import AuroraBackground from '../components/AuroraBackground'
import ErrorNotice from '../components/ErrorNotice'

export default function CustomerMenu() {
  const { tableId = '' } = useParams()
  if (!isValidTableId(tableId)) return <UnknownTable />
  return <TableMenu key={tableId} tableId={tableId} />
}

function TableMenu({ tableId }: { tableId: string }) {
  const { items, loading, error, refresh } = useMenuItems()

  const [cart, setCart] = useState<Record<string, CartItem>>({})
  const [activeCategory, setActiveCategory] = useState<Category>(CATEGORIES[0])
  const [cartOpen, setCartOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null)

  const sectionRefs = useRef<Record<string, HTMLElement | null>>({})
  const isManualScroll = useRef(false)

  const tableNumber = tableLabel(tableId)

  const grouped = useMemo(() => {
    const map: Record<Category, MenuItem[]> = {
      Starters: [],
      'Main Course': [],
      Beverages: [],
      Desserts: [],
    }
    items.forEach((it) => map[it.category]?.push(it))
    return map
  }, [items])

  const cartList = Object.values(cart)
  const cartTotal = cartList.reduce((s, it) => s + it.price * it.quantity, 0)
  const cartCount = cartList.reduce((s, it) => s + it.quantity, 0)

  // ── Cart mutations ─────────────────────────────────────────
  const addToCart = (item: MenuItem) => {
    setCart((prev) => ({
      ...prev,
      [item.id]: { ...item, quantity: (prev[item.id]?.quantity ?? 0) + 1 },
    }))
  }
  const decrement = (id: string) => {
    setCart((prev) => {
      const existing = prev[id]
      if (!existing) return prev
      const next = { ...prev }
      if (existing.quantity <= 1) delete next[id]
      else next[id] = { ...existing, quantity: existing.quantity - 1 }
      return next
    })
  }
  const incrementById = (id: string) => {
    setCart((prev) => {
      const existing = prev[id]
      if (!existing) return prev
      return { ...prev, [id]: { ...existing, quantity: existing.quantity + 1 } }
    })
  }

  // ── Category tab smooth scroll ─────────────────────────────
  const scrollToCategory = (cat: Category) => {
    setActiveCategory(cat)
    isManualScroll.current = true
    sectionRefs.current[cat]?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    window.setTimeout(() => {
      isManualScroll.current = false
    }, 700)
  }

  useEffect(() => {
    const handler = () => {
      if (isManualScroll.current) return
      const offset = 180
      let current = CATEGORIES[0]
      for (const cat of CATEGORIES) {
        const el = sectionRefs.current[cat]
        if (el && el.getBoundingClientRect().top <= offset) current = cat
      }
      // The last section can be too short to ever reach the top.
      const atBottom = window.innerHeight + window.scrollY >= document.body.scrollHeight - 4
      setActiveCategory(atBottom ? CATEGORIES[CATEGORIES.length - 1] : current)
    }
    window.addEventListener('scroll', handler, { passive: true })
    return () => window.removeEventListener('scroll', handler)
  }, [])

  // ── Place order ────────────────────────────────────────────
  const confirmOrder = async (specialInstructions: string) => {
    setSubmitting(true)
    try {
      const order = await placeOrder({
        tableId,
        tableNumber,
        items: cartList.map((it) => ({
          id: it.id,
          name: it.name,
          price: it.price,
          quantity: it.quantity,
          isVeg: it.isVeg,
        })),
        totalAmount: cartTotal,
        specialInstructions,
      })
      setPlacedOrder(order)
      setCart({})
      setCartOpen(false)
    } catch (err) {
      toast.error('Could not place order. Please try again.')
      console.error(err)
    } finally {
      setSubmitting(false)
    }
  }

  if (placedOrder) {
    return <OrderSuccess order={placedOrder} onNewOrder={() => setPlacedOrder(null)} />
  }

  return (
    <div className="relative min-h-screen text-white">
      <AuroraBackground subtle />
      <div className="relative mx-auto min-h-screen max-w-[480px]">
        {/* Top banner */}
        <header className="sticky top-0 z-30 glass-strong">
          <div className="flex items-center justify-between px-4 py-3.5">
            <Link to="/" className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-gold text-charcoal shadow-glow-gold">
                🌶️
              </span>
              <div className="leading-tight">
                <p className="font-display text-base font-bold">Café Spice</p>
                <p className="flex items-center gap-1 text-[11px] text-white/45">
                  <Star size={10} className="fill-gold text-gold" /> 4.8 · Hyderabad
                </p>
              </div>
            </Link>
            <span className="rounded-full bg-gradient-gold px-3 py-1 text-xs font-bold text-charcoal shadow-glow-gold">
              {tableNumber}
            </span>
          </div>

          {/* Category tabs */}
          <nav className="no-scrollbar flex gap-2 overflow-x-auto border-t border-white/10 px-3 py-2.5">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => scrollToCategory(cat)}
                className={`flex-none whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-semibold transition ${
                  activeCategory === cat
                    ? 'bg-gradient-gold text-charcoal shadow-glow-gold'
                    : 'border border-white/10 bg-white/5 text-white/60 hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </nav>
        </header>

        {/* Menu list */}
        <main className="px-3 pb-32 pt-4">
          {loading ? (
            <MenuSkeleton />
          ) : error ? (
            <ErrorNotice message={error} onRetry={refresh} />
          ) : (
            CATEGORIES.map((cat) => {
              const list = grouped[cat]
              if (!list || list.length === 0) return null
              return (
                <section
                  key={cat}
                  ref={(el) => {
                    sectionRefs.current[cat] = el
                  }}
                  className="scroll-anchor mb-7"
                >
                  <h2 className="mb-3 flex items-center gap-2 px-1 font-display text-lg font-bold text-white">
                    {cat}
                    <span className="rounded-full bg-white/5 px-2 py-0.5 text-xs font-medium text-white/40">
                      {list.length}
                    </span>
                  </h2>
                  <div className="space-y-3">
                    {list.map((item) => (
                      <MenuCard
                        key={item.id}
                        item={item}
                        quantity={cart[item.id]?.quantity ?? 0}
                        onAdd={addToCart}
                        onIncrement={(i) => incrementById(i.id)}
                        onDecrement={(i) => decrement(i.id)}
                      />
                    ))}
                  </div>
                </section>
              )
            })
          )}
        </main>

        {/* Floating cart bar */}
        {cartCount > 0 && (
          <div className="fixed bottom-0 left-1/2 z-40 w-full max-w-[480px] -translate-x-1/2 px-3 pb-3">
            <button
              onClick={() => setCartOpen(true)}
              className="flex w-full animate-slide-up items-center justify-between rounded-2xl bg-gradient-gold px-5 py-3.5 text-charcoal shadow-glow-gold transition active:scale-[0.98]"
            >
              <span className="flex items-center gap-2 font-bold">
                <ShoppingBag size={20} />
                {cartCount} item{cartCount === 1 ? '' : 's'} • {formatINR(cartTotal)}
              </span>
              <span className="font-black">Place Order →</span>
            </button>
          </div>
        )}

        <CartDrawer
          open={cartOpen}
          items={cartList}
          tableNumber={tableNumber}
          submitting={submitting}
          onClose={() => setCartOpen(false)}
          onIncrement={incrementById}
          onDecrement={decrement}
          onConfirm={confirmOrder}
        />
      </div>
    </div>
  )
}

// ── Unknown table ────────────────────────────────────────────
function UnknownTable() {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center px-6 text-center text-white">
      <AuroraBackground />
      <h1 className="font-display text-2xl font-bold">We don't recognise this table</h1>
      <p className="mt-2 max-w-sm text-white/55">
        Please scan the QR code on your table again, or ask our staff for help.
      </p>
      <Link
        to="/"
        className="mt-6 flex items-center gap-2 text-sm font-semibold text-white/50 hover:text-white"
      >
        <ArrowLeft size={16} /> Back to home
      </Link>
    </div>
  )
}

// ── Success screen ───────────────────────────────────────────
const STATUS_MESSAGE: Record<OrderStatus, { title: string; detail: string; icon: typeof Clock }> = {
  pending: {
    title: 'Order Placed! 🎉',
    detail: 'The kitchen has your order and will start on it soon.',
    icon: Clock,
  },
  preparing: { title: 'Being prepared', detail: 'The chef is cooking your food now.', icon: ChefHat },
  ready: { title: 'Ready!', detail: 'Your food is on its way to your table.', icon: CheckCircle2 },
  completed: { title: 'Enjoy your meal!', detail: 'This order is complete.', icon: CheckCircle2 },
}

const TRACKED_STEPS: { status: OrderStatus; label: string }[] = [
  { status: 'pending', label: 'Received' },
  { status: 'preparing', label: 'Preparing' },
  { status: 'ready', label: 'Ready' },
]

function OrderSuccess({ order: placed, onNewOrder }: { order: Order; onNewOrder: () => void }) {
  const [order, setOrder] = useState(placed)
  useEffect(() => subscribeToOrder(placed.id, setOrder), [placed.id])

  const { title, detail, icon: StatusIcon } = STATUS_MESSAGE[order.status]
  const reached = TRACKED_STEPS.findIndex((step) => step.status === order.status)
  const currentStep = reached === -1 ? TRACKED_STEPS.length - 1 : reached

  return (
    <div className="relative min-h-screen text-white">
      <AuroraBackground />
      <div className="relative mx-auto flex min-h-screen max-w-[480px] flex-col px-6 py-10">
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <div className="relative mb-4">
            <div className="absolute inset-0 animate-glow-pulse rounded-full bg-green-500/40 blur-2xl" />
            <div className="relative flex h-24 w-24 animate-bounce-in items-center justify-center rounded-full border border-green-400/40 bg-green-500/15">
              <StatusIcon size={56} className="text-green-400" />
            </div>
          </div>
          <div aria-live="polite">
            <h1 className="font-display text-2xl font-bold">{title}</h1>
            <p className="mt-2 text-white/55">{detail}</p>
          </div>

          <ol className="mt-6 grid w-full grid-cols-3 gap-2" aria-label="Order progress">
            {TRACKED_STEPS.map((step, i) => (
              <li
                key={step.status}
                aria-current={i === currentStep ? 'step' : undefined}
                className={`text-xs font-semibold ${i <= currentStep ? 'text-gold' : 'text-white/35'}`}
              >
                <span
                  className={`mb-2 block h-1.5 rounded-full ${i <= currentStep ? 'bg-gradient-gold' : 'bg-white/10'}`}
                />
                {step.label}
              </li>
            ))}
          </ol>

          <div className="mt-8 w-full rounded-2xl glass p-5 text-left">
            <div className="flex items-center justify-between border-b border-dashed border-white/15 pb-3">
              <span className="font-display font-bold text-white">{order.orderId}</span>
              <span className="rounded-full bg-gradient-gold px-3 py-0.5 text-xs font-bold text-charcoal">
                {order.tableNumber}
              </span>
            </div>
            <ul className="space-y-2 py-3">
              {order.items.map((it) => (
                <li key={it.id} className="flex justify-between text-sm">
                  <span className="text-white/70">
                    {it.quantity}× {it.name}
                  </span>
                  <span className="font-semibold text-white">{formatINR(it.price * it.quantity)}</span>
                </li>
              ))}
            </ul>
            {order.specialInstructions && (
              <p className="mb-3 rounded-lg border border-gold/20 bg-gold/10 px-3 py-2 text-xs text-gold">
                📝 {order.specialInstructions}
              </p>
            )}
            <div className="flex items-center justify-between border-t border-dashed border-white/15 pt-3">
              <span className="font-bold text-white">Total</span>
              <span className="font-display text-lg font-bold text-gradient-gold">
                {formatINR(order.totalAmount)}
              </span>
            </div>
          </div>
        </div>

        <div className="mt-8 space-y-3">
          <button
            onClick={onNewOrder}
            className="w-full rounded-xl bg-gradient-gold py-3.5 font-bold text-charcoal shadow-glow-gold transition hover:brightness-105"
          >
            Order More Items
          </button>
          <Link
            to="/"
            className="flex items-center justify-center gap-2 text-sm font-semibold text-white/40 hover:text-white/70"
          >
            <ArrowLeft size={16} /> Back to home
          </Link>
        </div>
      </div>
    </div>
  )
}

// ── Loading skeleton ─────────────────────────────────────────
function MenuSkeleton() {
  return (
    <div className="space-y-3">
      <div className="mb-3 h-6 w-32 rounded shimmer" />
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex gap-3 rounded-2xl glass p-3">
          <div className="h-24 w-24 flex-none rounded-xl shimmer" />
          <div className="flex flex-1 flex-col gap-2 py-1">
            <div className="h-4 w-3/4 rounded shimmer" />
            <div className="h-3 w-full rounded shimmer" />
            <div className="mt-auto flex justify-between">
              <div className="h-4 w-12 rounded shimmer" />
              <div className="h-7 w-16 rounded-lg shimmer" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
