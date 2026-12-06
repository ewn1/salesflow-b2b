import type { MonthlySales, Period } from './api'

// A month as a plain counter ("2026-03" and "2026-03-10" both give the same
// number), so stepping to the next month is "+ 1" and the year rollover takes
// care of itself.
function monthIndex(text: string): number {
  const year = Number(text.slice(0, 4))
  const month = Number(text.slice(5, 7))
  return year * 12 + (month - 1)
}

function monthKey(index: number): string {
  const year = Math.floor(index / 12)
  const month = (index % 12) + 1
  return `${year}-${String(month).padStart(2, '0')}`
}

// The API leaves out months without orders. A column chart needs them back
// (as zeros) or the time axis lies. The range comes from the period when it
// has that limit, and from the data otherwise.
export function fillMonths(
  months: MonthlySales[],
  period: Period,
): MonthlySales[] {
  const byMonth = new Map(months.map((row) => [row.month, row]))
  const indexes = months.map((row) => monthIndex(row.month))

  const start = period.from ? monthIndex(period.from) : Math.min(...indexes)
  const end = period.to ? monthIndex(period.to) : Math.max(...indexes)

  // Math.min() / Math.max() of an empty list are ±Infinity: no data and no
  // limit on that side means there is no range to draw.
  if (!Number.isFinite(start) || !Number.isFinite(end)) return []

  const result: MonthlySales[] = []
  for (let index = start; index <= end; index++) {
    const key = monthKey(index)
    result.push(byMonth.get(key) ?? { month: key, revenue: 0, ordersCount: 0 })
  }
  return result
}
