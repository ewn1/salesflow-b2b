import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import PeriodFilter from './PeriodFilter'

const INVALID_RANGE = 'A data inicial não pode ser depois da data final.'

// Presets are computed from "today", so freeze the clock. Only Date is faked:
// timers stay real, which user-event needs to work.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 4, 12, 0))
})

afterEach(() => {
  vi.useRealTimers()
})

function setup() {
  const onChange = vi.fn()
  const user = userEvent.setup()
  render(<PeriodFilter onChange={onChange} />)
  return { onChange, user }
}

const button = (name: string) => screen.getByRole('button', { name })
const startField = () => screen.getByLabelText('Data inicial')
const endField = () => screen.getByLabelText('Data final')

describe('PeriodFilter', () => {
  it('offers the presets, with the whole period selected at first', () => {
    setup()

    expect(screen.getByRole('group', { name: 'Período' })).toBeInTheDocument()
    expect(button('Todo o período')).toHaveAttribute('aria-pressed', 'true')
    for (const name of [
      'Últimos 30 dias',
      'Últimos 90 dias',
      'Últimos 12 meses',
    ]) {
      expect(button(name)).toHaveAttribute('aria-pressed', 'false')
    }
  })

  it.each([
    ['Últimos 30 dias', { from: '2026-11-05', to: '2026-12-04' }],
    ['Últimos 90 dias', { from: '2026-09-06', to: '2026-12-04' }],
    ['Últimos 12 meses', { from: '2026-01-01', to: '2026-12-04' }],
  ])(
    'reports the period of "%s" and marks it as selected',
    async (name, period) => {
      const { onChange, user } = setup()

      await user.click(button(name))

      expect(onChange).toHaveBeenCalledWith(period)
      expect(button(name)).toHaveAttribute('aria-pressed', 'true')
      expect(button('Todo o período')).toHaveAttribute('aria-pressed', 'false')
    },
  )

  it('goes back to the whole period with no limits', async () => {
    const { onChange, user } = setup()

    await user.click(button('Últimos 30 dias'))
    await user.click(button('Todo o período'))

    expect(onChange).toHaveBeenLastCalledWith({})
    expect(button('Todo o período')).toHaveAttribute('aria-pressed', 'true')
  })

  it('applies a custom range and leaves no preset selected', async () => {
    const { onChange, user } = setup()

    await user.type(startField(), '2026-03-01')
    await user.type(endField(), '2026-03-31')
    await user.click(button('Aplicar'))

    expect(onChange).toHaveBeenCalledWith({
      from: '2026-03-01',
      to: '2026-03-31',
    })
    for (const name of [
      'Últimos 30 dias',
      'Últimos 90 dias',
      'Últimos 12 meses',
      'Todo o período',
    ]) {
      expect(button(name)).toHaveAttribute('aria-pressed', 'false')
    }
  })

  it('accepts a range with only one date', async () => {
    const { onChange, user } = setup()

    await user.type(startField(), '2026-03-01')
    await user.click(button('Aplicar'))

    expect(onChange).toHaveBeenCalledWith({ from: '2026-03-01' })
  })

  it('treats an empty custom range as the whole period', async () => {
    const { onChange, user } = setup()

    await user.click(button('Últimos 30 dias'))
    await user.click(button('Aplicar'))

    expect(onChange).toHaveBeenLastCalledWith({})
    expect(button('Todo o período')).toHaveAttribute('aria-pressed', 'true')
  })

  it('refuses a start date after the end date', async () => {
    const { onChange, user } = setup()

    await user.type(startField(), '2026-04-01')
    await user.type(endField(), '2026-03-01')
    await user.click(button('Aplicar'))

    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent(INVALID_RANGE)
    expect(startField()).toHaveAttribute('aria-invalid', 'true')
    expect(endField()).toHaveAttribute('aria-invalid', 'true')
    expect(startField()).toHaveFocus()
  })

  it('clears the error once the range is fixed and applied', async () => {
    const { onChange, user } = setup()

    await user.type(startField(), '2026-04-01')
    await user.type(endField(), '2026-03-01')
    await user.click(button('Aplicar'))
    await user.clear(startField())
    await user.type(startField(), '2026-03-01')
    await user.click(button('Aplicar'))

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(startField()).not.toHaveAttribute('aria-invalid', 'true')
    expect(onChange).toHaveBeenCalledWith({
      from: '2026-03-01',
      to: '2026-03-01',
    })
  })

  it('clears the dates and the error when a preset is chosen', async () => {
    const { user } = setup()

    await user.type(startField(), '2026-04-01')
    await user.type(endField(), '2026-03-01')
    await user.click(button('Aplicar'))
    await user.click(button('Últimos 90 dias'))

    expect(startField()).toHaveValue('')
    expect(endField()).toHaveValue('')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
