import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { jsonResponse, setupFetchMock } from '../test/http'
import { renderSignedIn } from '../test/renderSignedIn'

const SUMMARY = {
  revenue: '2500.50',
  orders_count: 12,
  average_ticket: '208.38',
  active_clients: 4,
}

describe('DashboardPage', () => {
  const fetchMock = setupFetchMock()

  // Answers the dashboard endpoints by URL. Set it BEFORE renderSignedIn:
  // the one-off answer for /auth/me/ queued there takes priority over it.
  function answer(
    summary: () => Promise<Response> = () =>
      Promise.resolve(jsonResponse(SUMMARY)),
  ) {
    fetchMock.mockImplementation((url: string | URL) => {
      const target = String(url)
      if (target.includes('/dashboard/summary/')) return summary()
      if (target.includes('/dashboard/')) {
        return Promise.resolve(jsonResponse([]))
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
})
