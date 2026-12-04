import { act, screen, waitFor } from '@testing-library/react'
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

  it('renders the upload form', async () => {
    await renderSignedIn('/upload', fetchMock)

    expect(
      screen.getByRole('heading', { name: 'Enviar vendas' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Arquivo CSV')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Enviar' })).toBeInTheDocument()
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
})
