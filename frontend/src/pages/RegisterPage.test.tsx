import { screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { setupFetchMock } from '../test/http'
import { renderApp } from '../test/renderApp'

describe('RegisterPage', () => {
  setupFetchMock()

  it('renders the registration form', () => {
    renderApp('/register')

    expect(
      screen.getByRole('heading', { name: 'Criar conta' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Usuário')).toBeInTheDocument()
    expect(screen.getByLabelText('E-mail')).toBeInTheDocument()
    expect(screen.getByLabelText('Senha')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Criar conta' }),
    ).toBeInTheDocument()
  })

  it('links back to the login page', () => {
    renderApp('/register')

    expect(
      screen.getByRole('link', { name: 'Já tenho conta' }),
    ).toHaveAttribute('href', '/login')
  })
})
