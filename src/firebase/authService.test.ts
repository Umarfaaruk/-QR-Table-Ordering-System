import { beforeEach, expect, it, vi } from 'vitest'
import { DEMO_CREDENTIALS, signIn, signOut, watchAuth } from './authService'

beforeEach(() => localStorage.clear())

it('tells the current tab about demo sign-in and sign-out', async () => {
  const listener = vi.fn()
  const stop = watchAuth(listener)
  await signIn(DEMO_CREDENTIALS.email, DEMO_CREDENTIALS.password)
  await signOut()
  stop()

  expect(listener.mock.calls).toEqual([[false], [true], [false]])
})

it('rejects a wrong demo password', async () => {
  await expect(signIn(DEMO_CREDENTIALS.email, 'nope')).rejects.toThrow('Invalid credentials')
})
