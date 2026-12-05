import type { Period } from './api'

export type PresetId = 'last30' | 'last90' | 'last12m' | 'all'

// Local calendar day as YYYY-MM-DD. toISOString() would convert to UTC and
// return tomorrow's date late in the evening in Brazil.
export function toISODate(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

// The Date constructor normalizes overflow (day 0 is the last day of the
// previous month), and it works on calendar days, so daylight saving time
// cannot shift the result the way subtracting milliseconds could.
function daysAgo(today: Date, days: number): Date {
  return new Date(today.getFullYear(), today.getMonth(), today.getDate() - days)
}

export function presetPeriod(id: PresetId, today: Date): Period {
  const to = toISODate(today)
  switch (id) {
    case 'last30':
      return { from: toISODate(daysAgo(today, 29)), to }
    case 'last90':
      return { from: toISODate(daysAgo(today, 89)), to }
    case 'last12m':
      // First day of the month 11 months back: 12 whole months, current one included.
      return {
        from: toISODate(
          new Date(today.getFullYear(), today.getMonth() - 11, 1),
        ),
        to,
      }
    case 'all':
      return {}
  }
}

// Empty strings mean "no limit on this side". ISO dates compare correctly as
// plain strings, so no Date parsing is needed.
export function validatePeriod(from: string, to: string): string | null {
  if (from && to && from > to) {
    return 'A data inicial não pode ser depois da data final.'
  }
  return null
}
