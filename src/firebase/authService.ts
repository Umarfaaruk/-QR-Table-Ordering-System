// ─────────────────────────────────────────────────────────────
// Auth service — Firebase Auth with a demo-mode fallback
// ─────────────────────────────────────────────────────────────
// In DEMO MODE there is no real backend, so we validate against the
// hardcoded demo credentials and persist a flag in localStorage.
// With Firebase configured, this uses Email/Password auth — create the
// admin user in the Firebase console first.
// ─────────────────────────────────────────────────────────────

import {
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  onAuthStateChanged,
} from 'firebase/auth'
import { auth, DEMO_MODE } from './config'

// Public by design: everything in the client bundle is readable by visitors.
export const DEMO_CREDENTIALS = { email: 'admin@cafespice.com', password: 'demo1234' }
const DEMO_KEY = 'cafespice_admin_session'

// `storage` events only fire in *other* tabs, so this tab is told directly.
const demoAuthListeners = new Set<() => void>()
const notifyDemoAuth = () => demoAuthListeners.forEach((listener) => listener())

export async function signIn(email: string, password: string): Promise<void> {
  if (DEMO_MODE || !auth) {
    if (email.trim().toLowerCase() === DEMO_CREDENTIALS.email && password === DEMO_CREDENTIALS.password) {
      localStorage.setItem(DEMO_KEY, 'true')
      notifyDemoAuth()
      return
    }
    throw new Error('Invalid credentials')
  }
  await signInWithEmailAndPassword(auth, email, password)
}

export async function signOut(): Promise<void> {
  if (DEMO_MODE || !auth) {
    localStorage.removeItem(DEMO_KEY)
    notifyDemoAuth()
    return
  }
  await fbSignOut(auth)
}

/** Subscribe to auth state. Returns an unsubscribe fn. */
export function watchAuth(callback: (isAuthed: boolean) => void): () => void {
  if (DEMO_MODE || !auth) {
    const handler = () => callback(localStorage.getItem(DEMO_KEY) === 'true')
    handler()
    demoAuthListeners.add(handler)
    window.addEventListener('storage', handler)
    return () => {
      demoAuthListeners.delete(handler)
      window.removeEventListener('storage', handler)
    }
  }
  return onAuthStateChanged(auth, (user) => callback(Boolean(user)))
}
