import { useState } from 'react'
import { useEscapeKey } from '../hooks/useEscapeKey'
import { X, Loader2 } from 'lucide-react'
import { CATEGORIES, type Category, type MenuItem } from '../types'
import FoodImage from './FoodImage'

interface MenuItemModalProps {
  initial?: MenuItem | null
  saving: boolean
  onClose: () => void
  onSave: (item: Omit<MenuItem, 'id'>) => void
}

const EMOJI_OPTIONS = ['🍛', '🍗', '🥘', '🍚', '🧀', '🥟', '🍲', '🐟', '☕', '🥤', '🍋', '🥭', '🍮', '🍫', '🍦', '🍰', '🥗', '🍜']

const inputCls =
  'w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-white placeholder-white/30 outline-none transition focus:border-gold/50 focus:ring-2 focus:ring-gold/20'

export default function MenuItemModal({ initial, saving, onClose, onSave }: MenuItemModalProps) {
  useEscapeKey(onClose, !saving)

  const [name, setName] = useState(initial?.name ?? '')
  const [category, setCategory] = useState<Category>(initial?.category ?? CATEGORIES[0])
  const [price, setPrice] = useState(initial?.price?.toString() ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [isVeg, setIsVeg] = useState(initial?.isVeg ?? true)
  const [emoji, setEmoji] = useState(initial?.emoji ?? '🍛')
  const [image, setImage] = useState(initial?.image ?? '')

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    onSave({
      name: name.trim(),
      category,
      price: Number(price) || 0,
      description: description.trim(),
      isVeg,
      image: image.trim() || undefined,
      emoji,
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 animate-fade-in bg-black/70 backdrop-blur-sm" onClick={saving ? undefined : onClose} />
      <div role="dialog" aria-modal="true" aria-labelledby="menu-item-title" className="relative max-h-full w-full max-w-md overflow-y-auto animate-scale-in rounded-3xl glass-strong shadow-glass-lg">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <h2 id="menu-item-title" className="font-display text-lg font-bold text-white">
            {initial ? 'Edit Item' : 'Add New Item'}
          </h2>
          <button onClick={onClose} aria-label="Close" className="rounded-full p-2 text-white/40 transition hover:bg-white/10 hover:text-white">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={submit} className="space-y-4 p-6">
          <div>
            <label htmlFor="item-name" className="mb-1 block text-sm font-semibold text-white/60">Name</label>
            <input id="item-name" required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Butter Chicken" className={inputCls} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="item-category" className="mb-1 block text-sm font-semibold text-white/60">Category</label>
              <select
                id="item-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
                className={`${inputCls} [&>option]:bg-ink-3`}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="item-price" className="mb-1 block text-sm font-semibold text-white/60">Price (₹)</label>
              <input id="item-price" required type="number" min={0} step="any" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="349" className={inputCls} />
            </div>
          </div>

          <div>
            <label htmlFor="item-description" className="mb-1 block text-sm font-semibold text-white/60">Description</label>
            <input id="item-description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short, appetising one-liner" className={inputCls} />
          </div>

          {/* Photo */}
          <div>
            <label htmlFor="item-photo" className="mb-1 block text-sm font-semibold text-white/60">Photo URL</label>
            <div className="flex items-center gap-3">
              <FoodImage
                src={image.trim() || undefined}
                alt={name || 'Preview'}
                emoji={emoji}
                className="h-16 w-16 flex-none"
                emojiClassName="text-2xl"
                rounded="rounded-lg"
              />
              <input
                id="item-photo"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                placeholder="https://… or /menu/dish.jpg"
                className={inputCls}
              />
            </div>
            <p className="mt-1.5 text-[11px] text-white/35">
              Leave blank to use the emoji tile. Local files go in{' '}
              <code className="text-white/50">public/menu/</code>.
            </p>
          </div>

          <div>
            <p className="mb-1.5 text-sm font-semibold text-white/60">
              Emoji <span className="font-normal text-white/35">(fallback)</span>
            </p>
            <div className="flex flex-wrap gap-1.5">
              {EMOJI_OPTIONS.map((e) => (
                <button
                  type="button"
                  key={e}
                  onClick={() => setEmoji(e)}
                  aria-pressed={emoji === e}
                  className={`flex h-9 w-9 items-center justify-center rounded-lg text-lg transition ${
                    emoji === e ? 'bg-gold/20 ring-2 ring-gold' : 'bg-white/5 hover:bg-white/10'
                  }`}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-3">
            <span className="text-sm font-semibold text-white/70">Vegetarian</span>
            <button
              type="button"
              role="switch"
              aria-checked={isVeg}
              aria-label="Vegetarian"
              onClick={() => setIsVeg((v) => !v)}
              className={`relative h-7 w-12 rounded-full transition ${isVeg ? 'bg-green-500' : 'bg-red-500'}`}
            >
              <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${isVeg ? 'left-6' : 'left-1'}`} />
            </button>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-white/10 py-3 font-bold text-white/70 transition hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-gold py-3 font-bold text-charcoal shadow-glow-gold transition hover:brightness-105 disabled:opacity-60"
            >
              {saving ? <Loader2 size={18} className="animate-spin" /> : null}
              {initial ? 'Save Changes' : 'Add Item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
