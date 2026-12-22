// No 0/O or 1/I, so staff can read a code out loud without mix-ups.
const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'

/** Short random code shown to guests and staff, e.g. "ORD-7KQ2M". */
export function createOrderCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(5))
  return `ORD-${Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('')}`
}
