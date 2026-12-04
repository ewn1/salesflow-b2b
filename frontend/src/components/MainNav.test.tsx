import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { setupFetchMock } from '../test/http'
import { renderApp } from '../test/renderApp'
import { renderSignedIn } from '../test/renderSignedIn'

describe('main navigation', () => {
  const fetchMock = setupFetchMock()

  it('offers the main pages to a signed-in user', async () => {
    await renderSignedIn('/', fetchMock)

    const nav = screen.getByRole('navigation', { name: 'Principal' })
    expect(nav).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Painel' })).toHaveAttribute(
      'href',
      '/',
    )
    expect(screen.getByRole('link', { name: 'Enviar vendas' })).toHaveAttribute(
      'href',
      '/upload',
    )
  })

  it('marks the current page', async () => {
    await renderSignedIn('/upload', fetchMock)

    expect(screen.getByRole('link', { name: 'Enviar vendas' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(screen.getByRole('link', { name: 'Painel' })).not.toHaveAttribute(
      'aria-current',
    )
  })

  it('takes the user to the upload page', async () => {
    const user = userEvent.setup()
    await renderSignedIn('/', fetchMock)

    await user.click(screen.getByRole('link', { name: 'Enviar vendas' }))

    expect(
      await screen.findByRole('heading', { name: 'Enviar vendas' }),
    ).toBeInTheDocument()
  })

  it('is not shown to a visitor who is not signed in', async () => {
    await renderApp('/login')

    expect(
      await screen.findByRole('button', { name: 'Usar tema claro' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })
})
