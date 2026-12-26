import { describe, expect, it } from 'vitest'
import { axisTicks } from './charts'

describe('axisTicks', () => {
  it('starts at zero for non-negative series', () => {
    expect(axisTicks([0, 120, 480])).toEqual([0, 200, 400, 600])
  })

  it('includes negative ticks when a month has refund income', () => {
    const ticks = axisTicks([-350, 0, 200])
    expect(ticks[0]).toBeLessThan(0)
    expect(ticks).toContain(0)
    expect(ticks[ticks.length - 1]).toBeGreaterThanOrEqual(200)
  })

  it('includes negative ticks when a month has expense refunds', () => {
    const ticks = axisTicks([-180, 0, 420])
    expect(ticks[0]).toBeLessThan(0)
    expect(ticks).toContain(0)
    expect(ticks[ticks.length - 1]).toBeGreaterThanOrEqual(420)
  })

  it('returns a zero tick for an empty or zero series', () => {
    expect(axisTicks([])).toEqual([0])
    expect(axisTicks([0, 0])).toEqual([0])
  })
})
