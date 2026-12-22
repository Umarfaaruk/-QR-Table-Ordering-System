/** Highest table number the QR generator can print. */
export const MAX_TABLES = 100

/** Matches the ids encoded in the QR codes: `table-1` … `table-100`. */
export function isValidTableId(tableId: string): boolean {
  const match = /^table-([1-9]\d{0,2})$/.exec(tableId)
  return match !== null && Number(match[1]) <= MAX_TABLES
}

/** `table-5` → "Table 5". */
export function tableLabel(tableId: string): string {
  return `Table ${tableId.replace(/^table-/, '')}`
}
