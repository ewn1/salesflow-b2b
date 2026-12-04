// Number and date formatting for the dashboard, always in pt-BR.

const currency = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
})

// "R$ 2,5 mil", "R$ 2,4 mi": short enough for cards and chart axes.
const compactCurrency = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  notation: 'compact',
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
})

const integer = new Intl.NumberFormat('pt-BR')

// Fixed lists instead of Intl: the browser's own month names come with dots
// and "de" ("jan. de 26"), and they depend on the locale data installed.
const MONTHS = [
  ['jan', 'janeiro'],
  ['fev', 'fevereiro'],
  ['mar', 'março'],
  ['abr', 'abril'],
  ['mai', 'maio'],
  ['jun', 'junho'],
  ['jul', 'julho'],
  ['ago', 'agosto'],
  ['set', 'setembro'],
  ['out', 'outubro'],
  ['nov', 'novembro'],
  ['dez', 'dezembro'],
] as const

export function formatCurrency(value: number): string {
  return currency.format(value)
}

export function formatCompactCurrency(value: number): string {
  return compactCurrency.format(value)
}

export function formatInteger(value: number): string {
  return integer.format(value)
}

// Reads "YYYY-MM" (what the API sends) or returns null for anything else.
function parseMonth(month: string) {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(month)
  if (!match) return null
  return { year: match[1], names: MONTHS[Number(match[2]) - 1] }
}

// "2026-03" -> "mar/26"
export function formatMonth(month: string): string {
  const parsed = parseMonth(month)
  if (!parsed) return month
  return `${parsed.names[0]}/${parsed.year.slice(2)}`
}

// "2026-03" -> "março de 2026"
export function formatMonthLong(month: string): string {
  const parsed = parseMonth(month)
  if (!parsed) return month
  return `${parsed.names[1]} de ${parsed.year}`
}
