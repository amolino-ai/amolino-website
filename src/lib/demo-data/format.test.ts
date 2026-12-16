import { describe, expect, it } from 'vitest'
import { formatCurrency, formatCurrencyCompact, formatDate } from './format'

describe('formatCurrencyCompact', () => {
  it.each([
    [0, '$0'],
    [999, '$999'],
    [1_000, '$1K'],
    [29_500, '$29.5K'],
    [271_200, '$271.2K'],
    [3_865_500, '$3.9M'],
    [10_000_000, '$10M'],
    [2_500_000_000, '$2.5B'],
  ])('formats %d as %s', (value, expected) => {
    expect(formatCurrencyCompact(value)).toBe(expected)
  })

  it('puts the minus sign after the currency symbol, as the app does', () => {
    expect(formatCurrencyCompact(-1_600_000)).toBe('$-1.6M')
    expect(formatCurrencyCompact(-500)).toBe('$-500')
  })

  it('drops a trailing ".0" instead of showing it', () => {
    expect(formatCurrencyCompact(4_000_000)).toBe('$4M')
    expect(formatCurrencyCompact(4_040_000)).toBe('$4M')
  })
})

describe('formatCurrency', () => {
  it('shows whole dollars with thousands separators', () => {
    expect(formatCurrency(1_150_000)).toBe('$1,150,000')
    expect(formatCurrency(1_072)).toBe('$1,072')
  })
})

describe('formatDate', () => {
  it.each([
    ['2026-11-30', 'monthDay', 'November 30'],
    ['2026-10-16', 'shortMonthDay', 'Oct 16'],
    ['2026-10-05', 'axisDay', 'Oct 05'],
    ['2026-10-05', 'fullDay', 'Oct 05, 2026'],
    ['2026-06-07', 'mediumDate', 'Jun 7, 2026'],
    ['2026-10-20T06:15:00Z', 'monthYear', 'October 2026'],
    ['2026-10-20T06:15:00Z', 'dayTime', 'Oct 20, 06:15'],
  ] as const)('formats %s as %s: %s', (value, format, expected) => {
    expect(formatDate(value, format)).toBe(expected)
  })

  it('keeps a calendar date on the same day in every timezone', () => {
    expect(formatDate('2026-01-01', 'fullDay')).toBe('Jan 01, 2026')
  })
})
