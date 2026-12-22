// localStorage can be unavailable (private mode, blocked cookies, full quota).
// Values are mirrored in memory so the demo still works within one tab.

const memory = new Map<string, string>()

export function readJSON<T>(key: string): T | null {
  try {
    const raw = memory.get(key) ?? localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

export function writeJSON(key: string, value: unknown) {
  const raw = JSON.stringify(value)
  try {
    localStorage.setItem(key, raw)
    memory.delete(key)
  } catch {
    memory.set(key, raw)
  }
}

export function removeKey(key: string) {
  memory.delete(key)
  try {
    localStorage.removeItem(key)
  } catch {
    // Nothing persisted to remove.
  }
}
