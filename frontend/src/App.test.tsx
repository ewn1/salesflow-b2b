import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { getAccessToken, saveTokens } from './auth/tokenStorage'
import { restoreSession } from './store'
import { jsonResponse, setupFetchMock } from './test/http'
import { renderApp } from './test/renderApp'

const alice = { id: 1, username: 'alice', email: 'alice@example.com' }

describe('header', () => {
  const fetchMock = setupFetchMock()

  it('offers no logout button to an anonymous visitor', () => {
    renderApp('/login')

    expect(
      screen.queryByRole('button', { name: 'Sair' }),
    ).not.toBeInTheDocument()
  })

  it('lets any visitor switch the theme', () => {
    renderApp('/login')

    expect(
      screen.getByRole('button', { name: 'Usar tema claro' }),
    ).toBeInTheDocument()
  })

  it('lets a signed-in user log out', async () => {
    const user = userEvent.setup()
    saveTokens({ access: 'access-1', refresh: 'refresh-1' })
    fetchMock.mockResolvedValueOnce(jsonResponse(alice))
    const { store } = renderApp('/')
    await act(() => restoreSession(store))

    await user.click(await screen.findByRole('button', { name: 'Sair' }))

    expect(
      await screen.findByRole('heading', { name: 'Entrar' }),
    ).toBeInTheDocument()
    expect(getAccessToken()).toBeNull()
  })

  it('shows the logo as decoration beside the app name', () => {
    renderApp('/login')

    const title = screen.getByRole('heading', { level: 1 })
    // The text stays the accessible name; the drawing is not read twice.
    expect(title).toHaveAccessibleName('Sales Flow B2B')
    expect(title.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })
})

describe('footer', () => {
  setupFetchMock()

  it('credits the author and links to the source code', () => {
    renderApp('/login')

    const footer = screen.getByRole('contentinfo')
    expect(footer).toHaveTextContent('projeto de portfólio de Edwim Marciano.')

    const link = within(footer).getByRole('link', { name: 'Código no GitHub' })
    expect(link).toHaveAttribute(
      'href',
      'https://github.com/ewn1/salesflow-b2b',
    )
    // Opens a new tab, so it must not hand the page over to the new one.
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })
})
