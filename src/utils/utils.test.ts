import { describe, expect, it } from 'vitest'
import { formatINR, summariseItems, timeAgo } from './format'
import { createOrderCode } from './orderCode'
import { isValidTableId, tableLabel } from './table'

describe('format', () => {
  it('groups rupees the Indian way', () => {
    expect(formatINR(627)).toBe('₹627')
    expect(formatINR(1234567)).toBe('₹12,34,567')
  })

  it('describes elapsed time', () => {
    const ago = (seconds: number) => timeAgo(Date.now() - seconds * 1000)
    expect(ago(2)).toBe('just now')
    expect(ago(60)).toBe('1 min ago')
    expect(ago(7200)).toBe('2 hrs ago')
  })

  it('summarises items', () => {
    expect(summariseItems([{ name: 'Lassi', quantity: 1 }, { name: 'Kulfi', quantity: 2 }])).toBe(
      '1x Lassi, 2x Kulfi',
    )
  })
})

describe('table ids', () => {
  it.each(['table-1', 'table-12', 'table-100'])('accepts %s', (id) => {
    expect(isValidTableId(id)).toBe(true)
  })

  it.each(['', 'table-0', 'table-101', 'table-05', 'table-x', '5', 'table-5x'])('rejects "%s"', (id) => {
    expect(isValidTableId(id)).toBe(false)
  })

  it('labels a table', () => expect(tableLabel('table-5')).toBe('Table 5'))
})

it('creates readable order codes', () => {
  expect(createOrderCode()).toMatch(/^ORD-[2-9A-HJ-NP-Z]{5}$/)
})
