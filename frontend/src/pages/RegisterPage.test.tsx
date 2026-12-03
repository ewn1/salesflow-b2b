import { act, screen } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { jsonResponse, setupFetchMock } from '../test/http'
import { renderApp } from '../test/renderApp'

const PASSWORD = 'S3cure-pass-phrase!'
const alice = { id: 1, username: 'alice', email: 'alice@example.com' }

async function fillAndSubmit(user: UserEvent) {
  await user.type(screen.getByLabelText('Usuário'), 'alice')
  await user.type(screen.getByLabelText('E-mail'), 'alice@example.com')
  await user.type(screen.getByLabelText('Senha'), PASSWORD)
  await user.click(screen.getByRole('button', { name: 'Criar conta' }))
}

function sentBody(call: unknown[]): unknown {
  return JSON.parse(String((call[1] as RequestInit).body))
}

describe('RegisterPage', () => {
  const fetchMock = setupFetchMock()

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

  it('creates the account, signs in and reaches the dashboard', async () => {
    const user = userEvent.setup()
    fetchMock
      .mockResolvedValueOnce(jsonResponse(alice, 201))
      .mockResolvedValueOnce(
        jsonResponse({ access: 'access-1', refresh: 'refresh-1' }),
      )
      .mockResolvedValueOnce(jsonResponse(alice))
    renderApp('/register')

    await fillAndSubmit(user)

    expect(
      await screen.findByRole('heading', { name: 'Painel' }),
    ).toBeInTheDocument()

    const [registerCall, loginCall] = fetchMock.mock.calls
    expect(String(registerCall[0])).toMatch(/\/auth\/register\/$/)
    expect(sentBody(registerCall)).toEqual({
      username: 'alice',
      email: 'alice@example.com',
      password: PASSWORD,
    })
    expect(String(loginCall[0])).toMatch(/\/auth\/token\/$/)
    expect(sentBody(loginCall)).toEqual({
      username: 'alice',
      password: PASSWORD,
    })
  })

  it('shows each API error next to its field, in Portuguese', async () => {
    const user = userEvent.setup()
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        {
          username: ['Um usuário com este nome de usuário já existe.'],
          password: ['Esta senha é muito curta.', 'Esta senha é muito comum.'],
        },
        400,
      ),
    )
    renderApp('/register')

    await fillAndSubmit(user)

    expect(
      await screen.findByText('Um usuário com este nome de usuário já existe.'),
    ).toBeInTheDocument()

    const username = screen.getByLabelText('Usuário')
    expect(username).toHaveAttribute('aria-invalid', 'true')
    expect(username).toHaveAccessibleDescription(
      'Um usuário com este nome de usuário já existe.',
    )

    const password = screen.getByLabelText('Senha')
    expect(password).toHaveAttribute('aria-invalid', 'true')
    expect(password).toHaveAccessibleDescription(
      'Esta senha é muito curta. Esta senha é muito comum.',
    )

    expect(screen.getByLabelText('E-mail')).not.toHaveAttribute('aria-invalid')
    expect(fetchMock).toHaveBeenCalledOnce()
    expect(
      screen.getByRole('heading', { name: 'Criar conta' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('moves the focus to the first field with an error', async () => {
    const user = userEvent.setup()
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        {
          password: ['Esta senha é muito curta.'],
          email: ['Informe um endereço de e-mail válido.'],
        },
        400,
      ),
    )
    renderApp('/register')

    await fillAndSubmit(user)

    await screen.findByText('Informe um endereço de e-mail válido.')
    expect(screen.getByLabelText('E-mail')).toHaveFocus()
  })

  it.each([
    [
      'the server cannot be reached',
      () => fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch')),
      'Não foi possível conectar ao servidor. Tente novamente.',
    ],
    [
      'the server fails',
      () => fetchMock.mockResolvedValueOnce(jsonResponse({}, 500)),
      'Não foi possível criar a conta agora. Tente novamente em instantes.',
    ],
    [
      'the API refuses without pointing at a field',
      () =>
        fetchMock.mockResolvedValueOnce(
          jsonResponse({ detail: 'Bad request.' }, 400),
        ),
      'Não foi possível criar a conta agora. Tente novamente em instantes.',
    ],
  ])('shows an alert when %s', async (_situation, arrange, message) => {
    const user = userEvent.setup()
    arrange()
    renderApp('/register')

    await fillAndSubmit(user)

    expect(await screen.findByRole('alert')).toHaveTextContent(message)
  })

  it('disables the button and shows progress while the account is created', async () => {
    const user = userEvent.setup()
    let release: (response: Response) => void = () => undefined
    fetchMock.mockReturnValueOnce(
      new Promise<Response>((resolve) => {
        release = resolve
      }),
    )
    renderApp('/register')

    await fillAndSubmit(user)

    expect(screen.getByRole('button', { name: 'Criando...' })).toBeDisabled()

    await act(async () => {
      release(jsonResponse({ username: ['Nome já usado.'] }, 400))
    })

    expect(
      await screen.findByRole('button', { name: 'Criar conta' }),
    ).toBeEnabled()
  })
  it('explains that the account exists when signing in after it fails', async () => {
    const user = userEvent.setup()
    fetchMock
      .mockResolvedValueOnce(jsonResponse(alice, 201))
      .mockResolvedValueOnce(jsonResponse({ detail: 'Server error.' }, 500))
    renderApp('/register')

    await fillAndSubmit(user)

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Sua conta foi criada, mas não foi possível entrar agora. Tente entrar pela página de login.',
    )
    expect(
      screen.getByRole('heading', { name: 'Criar conta' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Criar conta' })).toBeEnabled()
  })
})
