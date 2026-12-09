import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { jsonResponse, setupFetchMock } from '../test/http'
import { renderSignedIn } from '../test/renderSignedIn'

vi.mock('../uploads/pollInterval', () => ({ POLL_INTERVAL_MS: 10 }))

const UPLOAD_ID = '6f1c1c1e-0000-4000-8000-000000000001'

function statusPayload(overrides: Record<string, unknown> = {}) {
  return {
    id: UPLOAD_ID,
    file: 'vendas.csv',
    status: 'PENDING',
    task_id: null,
    total_records: 0,
    processed_records: 0,
    error_log: '',
    created_at: '2026-12-04T10:00:00Z',
    ...overrides,
  }
}

describe('UploadPage', () => {
  const fetchMock = setupFetchMock()

  // Signs in, opens /upload, queues the server answers and sends a file.
  // `statuses` are the successive answers of the status endpoint; the last
  // one repeats forever (a fresh Response each time, bodies are single-use).
  async function startUpload(...statuses: Record<string, unknown>[]) {
    await renderSignedIn('/upload', fetchMock)
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        { message: 'ok', upload_id: UPLOAD_ID, status: 'PENDING' },
        202,
      ),
    )
    statuses.slice(0, -1).forEach((body) => {
      fetchMock.mockResolvedValueOnce(jsonResponse(body))
    })
    const last = statuses[statuses.length - 1]
    fetchMock.mockImplementation(() => Promise.resolve(jsonResponse(last)))

    const user = userEvent.setup()
    const file = new File(['a,b\n1,2'], 'vendas.csv', { type: 'text/csv' })
    await user.upload(screen.getByLabelText('Arquivo CSV'), file)
    await user.click(screen.getByRole('button', { name: 'Enviar' }))
    return file
  }

  const MAX_BYTES = 5 * 1024 * 1024

  function fileOf(name: string, bytes = 8) {
    return new File([new Uint8Array(bytes)], name, { type: 'text/csv' })
  }

  // applyAccept: false lets tests choose files the real picker could also
  // hand over (the user can switch the dialog to "All files").
  async function openPage() {
    await renderSignedIn('/upload', fetchMock)
    return userEvent.setup({ applyAccept: false })
  }

  function acceptUpload() {
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        { message: 'ok', upload_id: UPLOAD_ID, status: 'PENDING' },
        202,
      ),
    )
    fetchMock.mockImplementation(() =>
      Promise.resolve(jsonResponse(statusPayload({ status: 'COMPLETED' }))),
    )
  }

  async function send(user: ReturnType<typeof userEvent.setup>, file?: File) {
    if (file) await user.upload(screen.getByLabelText('Arquivo CSV'), file)
    await user.click(screen.getByRole('button', { name: 'Enviar' }))
  }

  const uploadCalls = () =>
    fetchMock.mock.calls.filter(
      ([url, init]) =>
        String(url).endsWith('/upload-csv/') && init?.method === 'POST',
    ).length

  it('renders the upload form', async () => {
    await renderSignedIn('/upload', fetchMock)

    expect(
      screen.getByRole('heading', { name: 'Enviar vendas' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Arquivo CSV')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Enviar' })).toBeInTheDocument()
  })

  it('offers a sample CSV to download', async () => {
    await renderSignedIn('/upload', fetchMock)

    const link = screen.getByRole('link', { name: 'Baixar CSV de exemplo' })
    expect(link).toHaveAttribute('href', '/vendas_exemplo.csv')
    // Saves the file instead of opening it as text in the browser.
    expect(link).toHaveAttribute('download')
  })

  it('points to the dashboard once the import is complete', async () => {
    await startUpload(
      statusPayload({
        status: 'COMPLETED',
        total_records: 2,
        processed_records: 2,
      }),
    )

    const status = screen.getByRole('status')
    await waitFor(() =>
      expect(status).toHaveTextContent('Abra o Painel para ver os dados.'),
    )
    // Inside the status, so it is not the "Painel" link of the main nav.
    expect(
      within(status).getByRole('link', { name: 'Painel' }),
    ).toHaveAttribute('href', '/')
  })

  it('sends the chosen file as the "file" field of a multipart body', async () => {
    const file = await startUpload(statusPayload({ status: 'COMPLETED' }))

    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('Arquivo recebido'),
    )
    const [url, init] = fetchMock.mock.calls[1]
    expect(String(url)).toContain('/upload-csv/')
    expect(init.method).toBe('POST')
    expect(init.body).toBeInstanceOf(FormData)
    expect((init.body as FormData).get('file')).toBe(file)
  })

  it('shows that the file is queued while the status is PENDING', async () => {
    await startUpload(statusPayload({ status: 'PENDING' }))

    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        'Na fila para processamento.',
      ),
    )
  })

  it('shows a progress bar while the status is PROCESSING', async () => {
    await startUpload(
      statusPayload({
        status: 'PROCESSING',
        total_records: 200,
        processed_records: 50,
      }),
    )

    const bar = await screen.findByRole('progressbar', {
      name: 'Progresso da importação',
    })
    expect(bar).toHaveAttribute('value', '50')
    expect(bar).toHaveAttribute('max', '200')
    expect(screen.getByRole('status')).toHaveTextContent('50 de 200 registros')
  })

  it('announces completion and stops polling', async () => {
    await startUpload(
      statusPayload({ status: 'PROCESSING', total_records: 2 }),
      statusPayload({
        status: 'COMPLETED',
        total_records: 2,
        processed_records: 2,
      }),
    )

    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        'Importação concluída.',
      ),
    )
    expect(String(fetchMock.mock.calls[2][0])).toContain(
      `/upload-csv/${UPLOAD_ID}/status/`,
    )

    const callsAtEnd = fetchMock.mock.calls.length
    await act(() => new Promise((resolve) => setTimeout(resolve, 80)))
    expect(fetchMock.mock.calls.length).toBe(callsAtEnd)
  })

  it('announces failure and stops polling', async () => {
    await startUpload(
      statusPayload({ status: 'FAILED', error_log: 'Missing columns' }),
    )

    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        'A importação falhou.',
      ),
    )

    const callsAtEnd = fetchMock.mock.calls.length
    await act(() => new Promise((resolve) => setTimeout(resolve, 80)))
    expect(fetchMock.mock.calls.length).toBe(callsAtEnd)
  })

  it('summarizes a clean import without technical details', async () => {
    await startUpload(
      statusPayload({
        status: 'COMPLETED',
        total_records: 200,
        processed_records: 200,
      }),
    )

    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        '200 de 200 registros processados.',
      ),
    )
    expect(screen.queryByText('Detalhes técnicos')).not.toBeInTheDocument()
  })

  it('reports row errors and keeps the log under technical details', async () => {
    await startUpload(
      statusPayload({
        status: 'COMPLETED',
        total_records: 10,
        processed_records: 10,
        error_log: 'Line 2: invalid value\nLine 5: missing date',
      }),
    )

    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        '2 linhas com erro.',
      ),
    )
    const details = screen.getByText('Detalhes técnicos').closest('details')
    expect(details).toHaveTextContent('Line 2: invalid value')
    expect(details).toHaveTextContent('Line 5: missing date')
  })

  it('uses the singular when only one row has an error', async () => {
    await startUpload(
      statusPayload({
        status: 'COMPLETED',
        total_records: 10,
        processed_records: 10,
        error_log: 'Line 3: invalid value',
      }),
    )

    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('1 linha com erro.'),
    )
  })

  it('shows the technical details when the import fails', async () => {
    await startUpload(
      statusPayload({
        status: 'FAILED',
        error_log: 'Missing columns: data_pedido',
      }),
    )

    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        'A importação falhou.',
      ),
    )
    expect(
      screen.getByText('Detalhes técnicos').closest('details'),
    ).toHaveTextContent('Missing columns: data_pedido')
  })

  it('asks for a file when none was chosen and does not call the server', async () => {
    const user = await openPage()

    await send(user)

    const input = screen.getByLabelText('Arquivo CSV')
    expect(input).toBeInvalid()
    expect(input).toHaveAccessibleDescription(
      'Escolha um arquivo CSV antes de enviar.',
    )
    expect(input).toHaveFocus()
    expect(uploadCalls()).toBe(0)
  })

  it('rejects a file that is not a .csv without calling the server', async () => {
    const user = await openPage()

    await send(user, fileOf('vendas.txt'))

    expect(screen.getByLabelText('Arquivo CSV')).toHaveAccessibleDescription(
      'O arquivo precisa ser um CSV (.csv).',
    )
    expect(uploadCalls()).toBe(0)
  })

  it('accepts the .csv extension in any letter case', async () => {
    const user = await openPage()
    acceptUpload()

    await send(user, fileOf('VENDAS.CSV'))

    await waitFor(() => expect(uploadCalls()).toBe(1))
    expect(screen.getByLabelText('Arquivo CSV')).toBeValid()
  })

  it('rejects a file above 5 MB without calling the server', async () => {
    const user = await openPage()

    await send(user, fileOf('grande.csv', MAX_BYTES + 1))

    expect(screen.getByLabelText('Arquivo CSV')).toHaveAccessibleDescription(
      'O arquivo deve ter no máximo 5 MB.',
    )
    expect(uploadCalls()).toBe(0)
  })

  it('accepts a file of exactly 5 MB', async () => {
    const user = await openPage()
    acceptUpload()

    await send(user, fileOf('limite.csv', MAX_BYTES))

    await waitFor(() => expect(uploadCalls()).toBe(1))
    expect(screen.getByLabelText('Arquivo CSV')).toBeValid()
  })

  it('shows its own message when the server refuses the file', async () => {
    const user = await openPage()
    fetchMock.mockResolvedValueOnce(
      jsonResponse(
        { file: ['Invalid extension. Upload only .csv files.'] },
        400,
      ),
    )

    await send(user, fileOf('vendas.csv'))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'O servidor recusou o arquivo. Confira se ele é um CSV de até 5 MB.',
    )
  })

  it('tells the user when the server cannot be reached', async () => {
    const user = await openPage()
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))

    await send(user, fileOf('vendas.csv'))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível conectar ao servidor. Tente novamente.',
    )
  })

  it('shows a generic message for an unexpected server error', async () => {
    const user = await openPage()
    fetchMock.mockResolvedValueOnce(jsonResponse({ detail: 'boom' }, 500))

    await send(user, fileOf('vendas.csv'))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível enviar o arquivo agora. Tente novamente em instantes.',
    )
  })

  it('disables the button while the file is being sent', async () => {
    const user = await openPage()
    let release!: (response: Response) => void
    fetchMock.mockImplementationOnce(
      () => new Promise<Response>((resolve) => (release = resolve)),
    )
    fetchMock.mockImplementation(() =>
      Promise.resolve(jsonResponse(statusPayload({ status: 'COMPLETED' }))),
    )

    await send(user, fileOf('vendas.csv'))

    expect(
      await screen.findByRole('button', { name: 'Enviando...' }),
    ).toBeDisabled()

    await act(async () =>
      release(
        jsonResponse(
          { message: 'ok', upload_id: UPLOAD_ID, status: 'PENDING' },
          202,
        ),
      ),
    )

    expect(await screen.findByRole('button', { name: 'Enviar' })).toBeEnabled()
  })
})
