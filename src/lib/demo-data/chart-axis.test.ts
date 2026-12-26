import { describe, expect, it } from 'vitest'
import { getAxisTicks } from './chart-axis'
import { fillTemplate } from './fill-template'

describe('getAxisTicks', () => {
  it('rounds steps up to 1, 2, 5 or 10 times a power of ten', () => {
    expect(getAxisTicks(120_000, false)).toEqual([0, 50_000, 100_000, 150_000])
    expect(getAxisTicks(272_000, false)).toEqual([0, 100_000, 200_000, 300_000])
  })

  it('uses whole steps for counts, and still draws an axis when everything is 0', () => {
    expect(getAxisTicks(1, true)).toEqual([0, 1, 2, 3])
    expect(getAxisTicks(0, true)).toEqual([0, 1, 2, 3])
  })
})

describe('fillTemplate', () => {
  it('fills in values, and throws on a placeholder without one', () => {
    expect(fillTemplate('{days} days, {days}', { days: 3 })).toBe('3 days, 3')
    expect(() => fillTemplate('{dyas} days', { days: 3 })).toThrow('{dyas}')
  })
})
