import { describe, expect, it } from 'vitest'
import { presetPeriod, toISODate, validatePeriod } from './periods'

describe('toISODate', () => {
  it('formats a date as YYYY-MM-DD with zero padding', () => {
    expect(toISODate(new Date(2026, 0, 5))).toBe('2026-01-05')
  })

  it('uses the local calendar day, not the UTC one', () => {
    // 23:30 local is already the next day in UTC when the zone is behind it.
    expect(toISODate(new Date(2026, 11, 4, 23, 30))).toBe('2026-12-04')
  })
})

describe('presetPeriod', () => {
  it.each([
    // [today, days back, expected start]
    [new Date(2026, 11, 4), 'last30', '2026-11-05'],
    [new Date(2026, 11, 4), 'last90', '2026-09-06'],
    // Crosses a short month: Mar 1 minus 29 days is Jan 31.
    [new Date(2026, 2, 1), 'last30', '2026-01-31'],
  ] as const)('%s with %s starts on %s and ends today', (today, id, start) => {
    expect(presetPeriod(id, today)).toEqual({
      from: start,
      to: toISODate(today),
    })
  })

  it.each([
    [new Date(2026, 11, 4), '2026-01-01'],
    // Crosses the year boundary.
    [new Date(2027, 2, 15), '2026-04-01'],
  ])('last12m on %s starts on the first day of %s', (today, start) => {
    expect(presetPeriod('last12m', today)).toEqual({
      from: start,
      to: toISODate(today),
    })
  })

  it('has no limits for the whole period', () => {
    expect(presetPeriod('all', new Date(2026, 11, 4))).toEqual({})
  })
})

describe('validatePeriod', () => {
  it('accepts a start before the end', () => {
    expect(validatePeriod('2026-01-01', '2026-02-01')).toBeNull()
  })

  it('accepts the same day on both sides', () => {
    expect(validatePeriod('2026-01-01', '2026-01-01')).toBeNull()
  })

  it('accepts an open-ended range', () => {
    expect(validatePeriod('2026-01-01', '')).toBeNull()
    expect(validatePeriod('', '2026-02-01')).toBeNull()
    expect(validatePeriod('', '')).toBeNull()
  })

  it('rejects a start after the end', () => {
    expect(validatePeriod('2026-03-01', '2026-02-01')).toBe(
      'A data inicial não pode ser depois da data final.',
    )
  })
})
