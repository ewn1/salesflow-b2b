import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse, setupFetchMock } from '../test/http'
import { renderSignedIn } from '../test/renderSignedIn'

vi.mock('../dashboard/MonthlyColumns', () => ({
  default: () => 'columns-stub',
}))

vi.mock('../dashboard/RankedBars', () => ({
  default: () => 'bars-stub',
}))

const SUMMARY = {
  revenue: '2500.50',
  orders_count: 12,
  average_ticket: '208.38',
  active_clients: 4,
}

describe('DashboardPage', () => {
  const fetchMock = setupFetchMock()

  type Extra = {
    months?: unknown[]
    categories?: unknown[]
    states?: unknown[]
    segments?: unknown[]
    clients?: unknown[]
  }

  function answer(
    summary: () => Promise<Response> = () =>
      Promise.resolve(jsonResponse(SUMMARY)),
    {
      months = [],
      categories = [],
      states = [],
      segments = [],
      clients = [],
    }: Extra = {},
  ) {
    fetchMock.mockImplementation((url: string | URL) => {
      const target = String(url)
      if (target.includes('/dashboard/summary/')) return summary()
      if (target.includes('/dashboard/sales-by-month/')) {
        return Promise.resolve(jsonResponse(months))
      }
      if (target.includes('/dashboard/sales-by-category/')) {
        return Promise.resolve(jsonResponse(categories))
      }
      if (target.includes('/dashboard/sales-by-state/')) {
        return Promise.resolve(jsonResponse(states))
      }
      if (target.includes('/dashboard/sales-by-segment/')) {
        return Promise.resolve(jsonResponse(segments))
      }
      if (target.includes('/dashboard/top-clients/')) {
        return Promise.resolve(jsonResponse(clients))
      }
      return Promise.resolve(jsonResponse({}))
    })
  }

  // The label and its value share the same card element.
  const card = (label: string) => screen.getByText(label).parentElement

  it('shows the four summary figures once the data arrives', async () => {
    answer()
    await renderSignedIn('/', fetchMock)

    expect(await screen.findByText('Receita')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Painel' })).toBeInTheDocument()
    expect(card('Receita')).toHaveTextContent('R$ 2.500,50')
    expect(card('Pedidos')).toHaveTextContent('12')
    expect(card('Ticket médio')).toHaveTextContent('R$ 208,38')
    expect(card('Clientes ativos')).toHaveTextContent('4')
  })

  const EMPTY_SUMMARY = {
    revenue: '0',
    orders_count: 0,
    average_ticket: '0',
    active_clients: 0,
  }

  it('invites the user to upload a CSV when there are no sales at all', async () => {
    answer(() => Promise.resolve(jsonResponse(EMPTY_SUMMARY)))
    await renderSignedIn('/', fetchMock)

    expect(
      await screen.findByText('Ainda não há vendas no painel.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Enviar um CSV' })).toHaveAttribute(
      'href',
      '/upload',
    )
    // No zeroed cards, and the period filter stays so the user is not stuck.
    expect(screen.queryByText('Ticket médio')).not.toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Período' })).toBeInTheDocument()
  })

  it('says the period has no sales when a filter is applied', async () => {
    const user = userEvent.setup()
    answer(() => Promise.resolve(jsonResponse(EMPTY_SUMMARY)))
    await renderSignedIn('/', fetchMock)
    await screen.findByText('Ainda não há vendas no painel.')

    await user.click(screen.getByRole('button', { name: 'Últimos 30 dias' }))

    expect(
      await screen.findByText('Nenhuma venda neste período.'),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: 'Enviar um CSV' }),
    ).not.toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Período' })).toBeInTheDocument()
  })

  it('shows a loading message and no figures while loading', async () => {
    fetchMock.mockImplementation(() => new Promise(() => {}))
    await renderSignedIn('/', fetchMock)

    expect(
      await screen.findByText('Carregando dados do painel…'),
    ).toBeInTheDocument()
    expect(screen.queryByText('Receita')).not.toBeInTheDocument()
  })

  it('offers a retry when the data cannot be loaded', async () => {
    const user = userEvent.setup()
    answer(() => Promise.resolve(jsonResponse({ detail: 'boom' }, 500)))
    await renderSignedIn('/', fetchMock)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar os dados do painel.',
    )

    answer()
    await user.click(screen.getByRole('button', { name: 'Tentar de novo' }))

    expect(await screen.findByText('Receita')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('shows the monthly revenue under the figures', async () => {
    answer(undefined, {
      months: [{ month: '2026-03', revenue: '1500.50', orders_count: 7 }],
    })
    await renderSignedIn('/', fetchMock)

    expect(
      await screen.findByRole('heading', { name: 'Receita por mês' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/Melhor mês: março de 2026/)).toBeInTheDocument()
  })

  it('leaves the monthly revenue out when there are no months', async () => {
    answer()
    await renderSignedIn('/', fetchMock)
    await screen.findByText('Receita')

    expect(
      screen.queryByRole('heading', { name: 'Receita por mês' }),
    ).not.toBeInTheDocument()
  })

  it('shows the sales by category and the best clients', async () => {
    answer(undefined, {
      categories: [
        { category: 'Hardware', revenue: '700.50', orders_count: 6 },
        { category: 'Consultoria', revenue: '1800.00', orders_count: 6 },
      ],
      clients: [
        {
          client_id: 9,
          name: 'Acme Ltda',
          revenue: '1200.00',
          orders_count: 3,
        },
      ],
    })
    await renderSignedIn('/', fetchMock)

    expect(
      await screen.findByRole('heading', { name: 'Receita por categoria' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Melhores clientes' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Maior receita: Consultoria, com R\$\s1\.800,00\./),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Maior receita: Acme Ltda, com R\$\s1\.200,00\./),
    ).toBeInTheDocument()
  })

  it('leaves the rankings out when there is nothing to rank', async () => {
    answer()
    await renderSignedIn('/', fetchMock)
    await screen.findByText('Receita')

    expect(
      screen.queryByRole('heading', { name: 'Receita por categoria' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Melhores clientes' }),
    ).not.toBeInTheDocument()
  })

  it('shows the revenue by state and by segment', async () => {
    answer(undefined, {
      states: [
        { state: 'SP', revenue: '900.00', orders_count: 3 },
        { state: null, revenue: '100.00', orders_count: 1 },
      ],
      segments: [{ segment: null, revenue: '700.00', orders_count: 2 }],
    })
    await renderSignedIn('/', fetchMock)

    expect(
      await screen.findByRole('heading', { name: 'Receita por região' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Receita por segmento' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Maior receita: SP, com R\$\s900,00\./),
    ).toBeInTheDocument()
    // A blank segment in the CSV gets a name in Portuguese.
    expect(
      screen.getByText(
        /Maior receita: Segmento não informado, com R\$\s700,00\./,
      ),
    ).toBeInTheDocument()
  })

  it('names the orders without a category in Portuguese', async () => {
    answer(undefined, {
      categories: [{ category: null, revenue: '50.00', orders_count: 1 }],
    })
    await renderSignedIn('/', fetchMock)

    expect(
      await screen.findByText(/Maior receita: Sem categoria, com R\$\s50,00\./),
    ).toBeInTheDocument()
  })

  describe('period filter', () => {
    // The presets are computed from today, so freeze the clock (Date only).
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date(2026, 11, 4, 12, 0))
    })

    afterEach(() => {
      vi.useRealTimers()
    })

    const dashboardUrls = () =>
      fetchMock.mock.calls
        .map(([url]) => String(url))
        .filter((url) => url.includes('/dashboard/'))

    it('offers the period filter', async () => {
      answer()
      await renderSignedIn('/', fetchMock)
      await screen.findByText('Receita')

      expect(screen.getByRole('group', { name: 'Período' })).toBeInTheDocument()
    })

    it('keeps the filter available when loading fails', async () => {
      answer(() => Promise.resolve(jsonResponse({ detail: 'boom' }, 500)))
      await renderSignedIn('/', fetchMock)
      await screen.findByRole('alert')

      expect(screen.getByRole('group', { name: 'Período' })).toBeInTheDocument()
    })

    it('starts without any period limits', async () => {
      answer()
      await renderSignedIn('/', fetchMock)
      await screen.findByText('Receita')

      const urls = dashboardUrls()
      expect(urls.length).toBeGreaterThan(0)
      expect(urls.some((url) => url.includes('order_date'))).toBe(false)
    })

    it('asks every endpoint for the chosen period', async () => {
      const user = userEvent.setup()
      answer()
      await renderSignedIn('/', fetchMock)
      await screen.findByText('Receita')

      await user.click(screen.getByRole('button', { name: 'Últimos 30 dias' }))

      await waitFor(() => {
        const asked = dashboardUrls().filter((url) =>
          url.includes('order_date_after=2026-11-05'),
        )
        for (const endpoint of [
          '/dashboard/summary/',
          '/dashboard/sales-by-month/',
          '/dashboard/sales-by-category/',
          '/dashboard/top-clients/',
        ]) {
          expect(asked.some((url) => url.includes(endpoint))).toBe(true)
        }
        for (const url of asked) {
          expect(url).toContain('order_date_before=2026-12-04')
        }
      })
    })

    it('keeps the previous figures, marked as busy, while a new period loads', async () => {
      const user = userEvent.setup()
      answer()
      await renderSignedIn('/', fetchMock)
      await screen.findByText('Receita')

      // From now on the summary answers only when we say so.
      let release!: (response: Response) => void
      const pending = new Promise<Response>((resolve) => {
        release = resolve
      })
      answer(() => pending)

      await user.click(screen.getByRole('button', { name: 'Últimos 90 dias' }))

      const summary = screen.getByRole('region', { name: 'Resumo do período' })
      expect(summary).toHaveAttribute('aria-busy', 'true')
      expect(card('Receita')).toHaveTextContent('R$ 2.500,50')
      expect(screen.getByRole('status')).toHaveTextContent(
        'Atualizando dados do painel…',
      )

      release(jsonResponse({ ...SUMMARY, revenue: '9000.00' }))

      await waitFor(() => {
        expect(card('Receita')).toHaveTextContent('R$ 9.000,00')
      })
      expect(summary).toHaveAttribute('aria-busy', 'false')
      expect(screen.getByRole('status')).not.toHaveTextContent('Atualizando')
    })
  })
})
