import { describe, expect, it } from 'vitest'
import { ApiError } from '../api/client'
import { jsonResponse, setupFetchMock } from '../test/http'
import { fetchDashboard } from './api'

const PAYLOADS: Record<string, unknown> = {
  '/dashboard/summary/': {
    revenue: '2500.50',
    orders_count: 12,
    average_ticket: '208.38',
    active_clients: 4,
  },
  '/dashboard/sales-by-month/': [
    { month: '2026-01', revenue: '1000.00', orders_count: 5 },
    { month: '2026-02', revenue: '1500.50', orders_count: 7 },
  ],
  '/dashboard/sales-by-category/': [
    { category: 'Consultoria', revenue: '1800.00', orders_count: 6 },
    { category: 'Hardware', revenue: '700.50', orders_count: 6 },
  ],
  '/dashboard/sales-by-state/': [
    { state: 'SP', revenue: '1500.00', orders_count: 8 },
    { state: null, revenue: '1000.50', orders_count: 4 },
  ],
  '/dashboard/sales-by-segment/': [
    { segment: 'Varejo', revenue: '2500.50', orders_count: 12 },
  ],
  '/dashboard/top-clients/': [
    { client_id: 9, name: 'Acme Ltda', revenue: '1200.00', orders_count: 3 },
  ],
}

describe('fetchDashboard', () => {
  const fetchMock = setupFetchMock()

  function answerWith(overrides: Record<string, Response> = {}) {
    fetchMock.mockImplementation((url: string | URL) => {
      const path = Object.keys(PAYLOADS).find((p) => String(url).includes(p))
      if (path && overrides[path]) return Promise.resolve(overrides[path])
      return Promise.resolve(jsonResponse(path ? PAYLOADS[path] : {}))
    })
  }

  const urls = () => fetchMock.mock.calls.map(([url]) => String(url))

  it('returns every block with money converted to numbers', async () => {
    answerWith()

    const dashboard = await fetchDashboard({})

    expect(dashboard).toEqual({
      summary: {
        revenue: 2500.5,
        ordersCount: 12,
        averageTicket: 208.38,
        activeClients: 4,
      },
      months: [
        { month: '2026-01', revenue: 1000, ordersCount: 5 },
        { month: '2026-02', revenue: 1500.5, ordersCount: 7 },
      ],
      categories: [
        { name: 'Consultoria', revenue: 1800, ordersCount: 6 },
        { name: 'Hardware', revenue: 700.5, ordersCount: 6 },
      ],
      // A blank value stays null here; the screen chooses the words.
      states: [
        { name: 'SP', revenue: 1500, ordersCount: 8 },
        { name: null, revenue: 1000.5, ordersCount: 4 },
      ],
      segments: [{ name: 'Varejo', revenue: 2500.5, ordersCount: 12 }],
      clients: [
        { clientId: 9, name: 'Acme Ltda', revenue: 1200, ordersCount: 3 },
      ],
    })
  })

  it('sends the period to every endpoint', async () => {
    answerWith()

    await fetchDashboard({ from: '2026-01-01', to: '2026-03-31' })

    expect(urls()).toHaveLength(6)
    for (const url of urls()) {
      expect(url).toContain('order_date_after=2026-01-01')
      expect(url).toContain('order_date_before=2026-03-31')
    }
  })

  it('sends no period parameters when none is given', async () => {
    answerWith()

    await fetchDashboard({})

    for (const url of urls()) {
      expect(url).not.toContain('order_date')
    }
  })

  it('asks for the ten best clients', async () => {
    answerWith()

    await fetchDashboard({})

    const clientsUrl = urls().find((url) =>
      url.includes('/dashboard/top-clients/'),
    )
    expect(clientsUrl).toContain('limit=10')
  })

  it('fails as a whole when one endpoint fails', async () => {
    answerWith({
      '/dashboard/sales-by-month/': jsonResponse({ detail: 'boom' }, 500),
    })

    await expect(fetchDashboard({})).rejects.toBeInstanceOf(ApiError)
  })

  it('fills the months without orders with zeros', async () => {
    answerWith({
      '/dashboard/sales-by-month/': jsonResponse([
        { month: '2026-01', revenue: '100.00', orders_count: 1 },
        { month: '2026-04', revenue: '400.00', orders_count: 4 },
      ]),
    })

    const { months } = await fetchDashboard({})

    expect(months).toEqual([
      { month: '2026-01', revenue: 100, ordersCount: 1 },
      { month: '2026-02', revenue: 0, ordersCount: 0 },
      { month: '2026-03', revenue: 0, ordersCount: 0 },
      { month: '2026-04', revenue: 400, ordersCount: 4 },
    ])
  })

  it('covers the whole period, not only the months with orders', async () => {
    answerWith({
      '/dashboard/sales-by-month/': jsonResponse([
        { month: '2026-03', revenue: '300.00', orders_count: 3 },
      ]),
    })

    const { months } = await fetchDashboard({
      from: '2026-01-01',
      to: '2026-04-30',
    })

    expect(months.map((row) => row.month)).toEqual([
      '2026-01',
      '2026-02',
      '2026-03',
      '2026-04',
    ])
    expect(months[2]).toEqual({
      month: '2026-03',
      revenue: 300,
      ordersCount: 3,
    })
  })
})
