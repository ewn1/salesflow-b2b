import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import RankedRevenue from './RankedRevenue'
import type { RankedItem } from './RankedRevenue'

// The bars are drawn by Recharts (checked in the browser); here a stub only
// tells us whether the component decided to show them.
vi.mock('./RankedBars', () => ({
  default: () => 'bars-stub',
}))

const item = (
  key: string,
  label: string,
  revenue: number,
  ordersCount: number,
): RankedItem => ({ key, label, revenue, ordersCount })

// Deliberately out of order: the component has to do the ranking.
const ITEMS = [
  item('hw', 'Hardware', 700.5, 6),
  item('co', 'Consultoria', 1800, 6),
  item('sw', 'Software', 300, 2),
]

function setup(props: { busy?: boolean; items?: RankedItem[] } = {}) {
  return render(
    <RankedRevenue
      title="Receita por categoria"
      labelHeader="Categoria"
      items={props.items ?? ITEMS}
      busy={props.busy}
    />,
  )
}

describe('RankedRevenue', () => {
  it('shows the title and a summary with the biggest item', () => {
    setup()

    expect(
      screen.getByRole('heading', { name: 'Receita por categoria' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Maior receita: Consultoria, com R\$\s1\.800,00\./),
    ).toBeInTheDocument()
  })

  it('draws the bars in the chart view and not in the table view', async () => {
    const user = userEvent.setup()
    setup()

    expect(await screen.findByText('bars-stub')).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Ver como tabela' }))

    expect(screen.queryByText('bars-stub')).not.toBeInTheDocument()
    expect(screen.getByRole('table')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Ver como gráfico' }),
    ).toBeInTheDocument()
  })

  it('lists every item in the table, biggest revenue first', async () => {
    const user = userEvent.setup()
    setup()

    await user.click(screen.getByRole('button', { name: 'Ver como tabela' }))

    const table = screen.getByRole('table', { name: 'Receita por categoria' })
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent),
    ).toEqual(['Categoria', 'Receita', 'Pedidos'])

    const rows = within(table).getAllByRole('row').slice(1)
    expect(
      rows.map((row) => within(row).getByRole('rowheader').textContent),
    ).toEqual(['Consultoria', 'Hardware', 'Software'])

    const hardware = within(rows[1]).getAllByRole('cell')
    expect(hardware[0]).toHaveTextContent('R$ 700,50')
    expect(hardware[1]).toHaveTextContent('6')
  })

  it('marks itself as busy while new data loads', () => {
    const { rerender } = setup()
    const section = screen.getByRole('region', {
      name: 'Receita por categoria',
    })
    expect(section).toHaveAttribute('aria-busy', 'false')

    rerender(
      <RankedRevenue
        title="Receita por categoria"
        labelHeader="Categoria"
        items={ITEMS}
        busy
      />,
    )

    expect(section).toHaveAttribute('aria-busy', 'true')
  })

  it('draws nothing when there are no items', () => {
    const { container } = setup({ items: [] })

    expect(container).toBeEmptyDOMElement()
  })
})
