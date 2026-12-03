import { act } from '@testing-library/react'
import { saveTokens } from '../auth/tokenStorage'
import { restoreSession } from '../store'
import { jsonResponse, type setupFetchMock } from './http'
import { renderApp } from './renderApp'

export const alice = { id: 1, username: 'alice', email: 'alice@example.com' }

// Renders the app as a user who already has a stored session: the first
// fetch call (GET /auth/me/) confirms it, so private pages open normally.
export async function renderSignedIn(
  path: string,
  fetchMock: ReturnType<typeof setupFetchMock>,
) {
  saveTokens({ access: 'access-1', refresh: 'refresh-1' })
  fetchMock.mockResolvedValueOnce(jsonResponse(alice))
  const rendered = renderApp(path)
  await act(() => restoreSession(rendered.store))
  return rendered
}
