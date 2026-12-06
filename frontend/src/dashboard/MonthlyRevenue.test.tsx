import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { MonthlySales } from './api'
import MonthlyRevenue from './MonthlyRevenue'

const month = (
  key: string,
  revenue: number,
  ordersCount: number,
): MonthlySales => ({
  month: key,
  revenue,
  ordersCount,
})

const MONTHS = [
  month('2026-01', 1000, 5),
  month('2026-02', 0, 0),
  month('2026-03', 1500.5, 7),
]

describe('MonthlyRevenue', () => {
  it('shows the title and a text summary with the best month', () => {
    render(<MonthlyRevenue months={MONTHS} />)

    expect(
      screen.getByRole('heading', { name: 'Receita por mês' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Melhor mês: março de 2026, com R\$\s1\.500,50\./),
    ).toBeInTheDocument()
  })

  it('does not show the table until it is asked for', () => {
    render(<MonthlyRevenue months={MONTHS} />)

    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Ver como tabela' }),
    ).toBeInTheDocument()
  })

  it('shows every month, with revenue and orders, in the table', async () => {
    const user = userEvent.setup()
    render(<MonthlyRevenue months={MONTHS} />)

    await user.click(screen.getByRole('button', { name: 'Ver como tabela' }))

    const table = screen.getByRole('table', {
      name: 'Receita e pedidos por mês',
    })
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent),
    ).toEqual(['Mês', 'Receita', 'Pedidos'])

    const rows = within(table).getAllByRole('row').slice(1)
    expect(rows).toHaveLength(3)

    expect(within(rows[0]).getByRole('rowheader')).toHaveTextContent(
      'janeiro de 2026',
    )
    const march = within(rows[2]).getAllByRole('cell')
    expect(within(rows[2]).getByRole('rowheader')).toHaveTextContent(
      'março de 2026',
    )
    expect(march[0]).toHaveTextContent('R$ 1.500,50')
    expect(march[1]).toHaveTextContent('7')

    // A month without orders still has its row, with zeros.
    const february = within(rows[1]).getAllByRole('cell')
    expect(february[0]).toHaveTextContent('R$ 0,00')
    expect(february[1]).toHaveTextContent('0')
  })

  it('goes back to the chart view', async () => {
    const user = userEvent.setup()
    render(<MonthlyRevenue months={MONTHS} />)

    await user.click(screen.getByRole('button', { name: 'Ver como tabela' }))
    await user.click(screen.getByRole('button', { name: 'Ver como gráfico' }))

    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Ver como tabela' }),
    ).toBeInTheDocument()
  })

  it('says so when no month has any sales', () => {
    render(
      <MonthlyRevenue
        months={[month('2026-01', 0, 0), month('2026-02', 0, 0)]}
      />,
    )

    expect(
      screen.getByText('Nenhuma venda nos meses do período.'),
    ).toBeInTheDocument()
    expect(screen.queryByText(/Melhor mês/)).not.toBeInTheDocument()
  })

  it('draws nothing when there are no months at all', () => {
    const { container } = render(<MonthlyRevenue months={[]} />)

    expect(container).toBeEmptyDOMElement()
  })
})
