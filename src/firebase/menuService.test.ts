import { beforeEach, expect, it } from 'vitest'
import { addMenuItem, deleteMenuItem, fetchMenuItems, resetDemoMenu, updateMenuItem } from './menuService'
import { DEMO_MENU } from '../data/menuData'

beforeEach(() => localStorage.clear())

it('persists demo menu edits and can restore the sample menu', async () => {
  const [first, second] = DEMO_MENU
  const { id, ...data } = first
  await updateMenuItem(id, { ...data, price: 999 })
  await deleteMenuItem(second.id)
  await addMenuItem({ ...data, name: 'Haleem' })

  const menu = await fetchMenuItems()
  expect(menu.find((m) => m.id === id)?.price).toBe(999)
  expect(menu.some((m) => m.id === second.id)).toBe(false)
  expect(menu.at(-1)?.name).toBe('Haleem')

  resetDemoMenu()
  expect(await fetchMenuItems()).toEqual(DEMO_MENU)
})
