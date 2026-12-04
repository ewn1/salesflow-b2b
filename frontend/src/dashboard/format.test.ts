import { describe, expect, it } from 'vitest'
import {
  formatCompactCurrency,
  formatCurrency,
  formatInteger,
  formatMonth,
  formatMonthLong,
} from './format'

// Intl writes a non-breaking space between "R$" and the number (and before
// "mil"/"mi"), so the value never wraps in the middle. The tables below use
// plain spaces for readability and this turns them into the real thing.
const nb = (text: string) => text.replaceAll(' ', '\u00a0')

describe('formatCurrency', () => {
  it.each([
    [0, 'R$ 0,00'],
    [2500.5, 'R$ 2.500,50'],
    [1284000.456, 'R$ 1.284.000,46'],
  ])('writes %s as %s', (value, expected) => {
    expect(formatCurrency(value)).toBe(nb(expected))
  })
})

describe('formatCompactCurrency', () => {
  it.each([
    [0, 'R$ 0'],
    [950, 'R$ 950'],
    [2500, 'R$ 2,5 mil'],
    [12900, 'R$ 12,9 mil'],
    [2000000, 'R$ 2 mi'],
    [2431220, 'R$ 2,4 mi'],
    [1500000000, 'R$ 1,5 bi'],
  ])('writes %s as %s', (value, expected) => {
    expect(formatCompactCurrency(value)).toBe(nb(expected))
  })
})

describe('formatInteger', () => {
  it.each([
    [0, '0'],
    [1284, '1.284'],
    [1234567, '1.234.567'],
  ])('writes %s as %s', (value, expected) => {
    expect(formatInteger(value)).toBe(expected)
  })
})

describe('formatMonth', () => {
  it.each([
    ['2026-01', 'jan/26'],
    ['2026-03', 'mar/26'],
    ['2026-09', 'set/26'],
    ['2026-12', 'dez/26'],
  ])('writes %s as %s', (month, expected) => {
    expect(formatMonth(month)).toBe(expected)
  })

  it('returns the text untouched when it is not a YYYY-MM month', () => {
    expect(formatMonth('not a month')).toBe('not a month')
  })
})

describe('formatMonthLong', () => {
  it.each([
    ['2026-03', 'março de 2026'],
    ['2026-12', 'dezembro de 2026'],
  ])('writes %s as %s', (month, expected) => {
    expect(formatMonthLong(month)).toBe(expected)
  })
})
