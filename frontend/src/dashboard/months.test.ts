import { describe, expect, it } from 'vitest'
import type { MonthlySales } from './api'
import { fillMonths } from './months'

const month = (key: string, revenue = 0, ordersCount = 0): MonthlySales => ({
  month: key,
  revenue,
  ordersCount,
})

describe('fillMonths', () => {
  it('fills the months without orders with zeros', () => {
    const result = fillMonths(
      [month('2026-01', 100, 2), month('2026-04', 50, 1)],
      {},
    )

    expect(result).toEqual([
      month('2026-01', 100, 2),
      month('2026-02'),
      month('2026-03'),
      month('2026-04', 50, 1),
    ])
  })

  it('crosses the year boundary', () => {
    const result = fillMonths(
      [month('2026-11', 10, 1), month('2027-02', 20, 1)],
      {},
    )

    expect(result.map((row) => row.month)).toEqual([
      '2026-11',
      '2026-12',
      '2027-01',
      '2027-02',
    ])
  })

  it('returns nothing when there is no data and no period limits', () => {
    expect(fillMonths([], {})).toEqual([])
  })

  it('takes the limits from the period, even where there are no sales', () => {
    const result = fillMonths(
      [month('2026-03', 5, 1), month('2026-06', 7, 1)],
      {
        from: '2026-01-01',
        to: '2026-12-04',
      },
    )

    expect(result).toHaveLength(12)
    expect(result[0]).toEqual(month('2026-01'))
    expect(result[2]).toEqual(month('2026-03', 5, 1))
    expect(result[11]).toEqual(month('2026-12'))
  })

  it('takes the end from the data when the period has only a start', () => {
    const result = fillMonths([month('2026-05', 5, 1)], { from: '2026-03-10' })

    expect(result.map((row) => row.month)).toEqual([
      '2026-03',
      '2026-04',
      '2026-05',
    ])
  })

  it('takes the start from the data when the period has only an end', () => {
    const result = fillMonths([month('2026-05', 5, 1)], { to: '2026-07-20' })

    expect(result.map((row) => row.month)).toEqual([
      '2026-05',
      '2026-06',
      '2026-07',
    ])
  })

  it('shows every month of the period when there is no data at all', () => {
    const result = fillMonths([], { from: '2026-10-15', to: '2026-12-04' })

    expect(result).toEqual([
      month('2026-10'),
      month('2026-11'),
      month('2026-12'),
    ])
  })

  it('puts the months in chronological order whatever the input order', () => {
    const result = fillMonths(
      [month('2026-03', 3, 1), month('2026-01', 1, 1)],
      {},
    )

    expect(result.map((row) => row.month)).toEqual([
      '2026-01',
      '2026-02',
      '2026-03',
    ])
  })
})
