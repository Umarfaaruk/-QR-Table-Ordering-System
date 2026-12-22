// ─────────────────────────────────────────────────────────────
// Menu service — abstracts Firestore vs. demo data
// ─────────────────────────────────────────────────────────────

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  setDoc,
  writeBatch,
  type Firestore,
} from 'firebase/firestore'
import { db } from './config'
import { DEMO_MENU } from '../data/menuData'
import { readJSON, removeKey, writeJSON } from '../utils/storage'
import type { MenuItem } from '../types'

const MENU = 'menuItems'
const DEMO_MENU_KEY = 'cafespice_demo_menu'

type MenuItemData = Omit<MenuItem, 'id'>

const readDemoMenu = () => readJSON<MenuItem[]>(DEMO_MENU_KEY) ?? DEMO_MENU
const writeDemoMenu = (menu: MenuItem[]) => writeJSON(DEMO_MENU_KEY, menu)

/** Firestore rejects `undefined` values, so leave unset optional fields out. */
function toDoc({ image, ...rest }: MenuItemData): MenuItemData {
  return image ? { ...rest, image } : rest
}

/**
 * Until the restaurant has a menu of its own, customers see the sample menu.
 * Copy it into Firestore before the first admin edit so that edit applies to
 * a real document and the other dishes don't disappear.
 */
async function ensureSeeded(firestore: Firestore) {
  const existing = await getDocs(query(collection(firestore, MENU), limit(1)))
  if (!existing.empty) return
  const batch = writeBatch(firestore)
  DEMO_MENU.forEach(({ id, ...item }) => batch.set(doc(firestore, MENU, id), toDoc(item)))
  await batch.commit()
}

/** Fetch all menu items. Rejects if Firestore can't be reached. */
export async function fetchMenuItems(): Promise<MenuItem[]> {
  if (!db) return readDemoMenu()
  const snap = await getDocs(collection(db, MENU))
  if (snap.empty) return DEMO_MENU
  return snap.docs.map((d) => ({ ...(d.data() as MenuItemData), id: d.id }))
}

/** Add a new menu item. */
export async function addMenuItem(item: MenuItemData): Promise<void> {
  if (!db) {
    writeDemoMenu([...readDemoMenu(), { ...item, id: `item-${Date.now()}` }])
    return
  }
  await ensureSeeded(db)
  await addDoc(collection(db, MENU), toDoc(item))
}

/** Replace an existing menu item. */
export async function updateMenuItem(id: string, item: MenuItemData): Promise<void> {
  if (!db) {
    writeDemoMenu(readDemoMenu().map((m) => (m.id === id ? { ...item, id } : m)))
    return
  }
  await ensureSeeded(db)
  await setDoc(doc(db, MENU, id), toDoc(item))
}

/** Delete a menu item. */
export async function deleteMenuItem(id: string): Promise<void> {
  if (!db) {
    writeDemoMenu(readDemoMenu().filter((m) => m.id !== id))
    return
  }
  await ensureSeeded(db)
  await deleteDoc(doc(db, MENU, id))
}

/** Demo mode only: restore the original sample menu. */
export function resetDemoMenu() {
  removeKey(DEMO_MENU_KEY)
}
