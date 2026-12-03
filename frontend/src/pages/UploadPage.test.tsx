import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { jsonResponse, setupFetchMock } from '../test/http'
import { renderSignedIn } from '../test/renderSignedIn'

const UPLOAD_ID = '5b6c0e0e-62a1-4d57-9d7b-0d7b2f6c1a11'

describe('UploadPage', () => {
  const fetchMock = setupFetchMock()

  it('renders the upload form for a signed-in user', async () => {
    await renderSignedIn('/upload', fetchMock)

    expect(
      await screen.findByRole('heading', { name: 'Enviar vendas' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Arquivo CSV')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Enviar' })).toBeInTheDocument()
  })

  it('sends the chosen file and confirms it was received', async () => {
    const user = userEvent.setup()
    await renderSignedIn('/upload', fetchMock)
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        {
          message: 'File received. Processing started.',
          upload_id: UPLOAD_ID,
          status: 'PENDING',
        },
        202,
      ),
    )
    const file = new File(['a,b'], 'vendas.csv', { type: 'text/csv' })

    await user.upload(await screen.findByLabelText('Arquivo CSV'), file)
    await user.click(screen.getByRole('button', { name: 'Enviar' }))

    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('Arquivo recebido'),
    )

    const uploadCall = fetchMock.mock.calls[1]
    expect(String(uploadCall[0])).toMatch(/\/upload-csv\/$/)
    const body = (uploadCall[1] as RequestInit).body as FormData
    expect((body.get('file') as File).name).toBe('vendas.csv')
  })
})
