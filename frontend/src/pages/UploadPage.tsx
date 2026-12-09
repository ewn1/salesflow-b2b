import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Link } from 'react-router'
import { ApiError, request } from '../api/client'
import { useUploadStatus } from '../uploads/useUploadStatus'
import type { UploadStatus } from '../uploads/useUploadStatus'
import styles from './UploadPage.module.css'

type UploadReceipt = { upload_id: string; status: string }

// Same limit as the API (CSV_UPLOAD_MAX_BYTES): a file of exactly 5 MB is ok.
const MAX_BYTES = 5 * 1024 * 1024

function validateFile(file: File | null): string | null {
  if (!file) return 'Escolha um arquivo CSV antes de enviar.'
  if (!file.name.toLowerCase().endsWith('.csv')) {
    return 'O arquivo precisa ser um CSV (.csv).'
  }
  if (file.size > MAX_BYTES) return 'O arquivo deve ter no máximo 5 MB.'
  return null
}

function sendErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.status === 400
      ? 'O servidor recusou o arquivo. Confira se ele é um CSV de até 5 MB.'
      : 'Não foi possível enviar o arquivo agora. Tente novamente em instantes.'
  }
  // fetch rejects with a TypeError when the server cannot be reached
  return error instanceof TypeError
    ? 'Não foi possível conectar ao servidor. Tente novamente.'
    : 'Não foi possível enviar o arquivo agora. Tente novamente em instantes.'
}

function errorLines(log: string) {
  return log.split('\n').filter((line) => line.trim() !== '')
}

function TechnicalDetails({ log }: { log: string }) {
  return (
    <details className={styles.details}>
      <summary className={styles.summary}>Detalhes técnicos</summary>
      <pre className={styles.log}>{log}</pre>
    </details>
  )
}

function ImportProgress({ upload }: { upload: UploadStatus }) {
  switch (upload.status) {
    case 'COMPLETED': {
      const errors = errorLines(upload.error_log).length
      return (
        <>
          <p>Importação concluída.</p>
          {upload.total_records > 0 && (
            <p>
              {upload.processed_records} de {upload.total_records} registros
              processados.
            </p>
          )}
          {upload.processed_records > 0 && (
            <p>
              Abra o <Link to="/">Painel</Link> para ver os dados.
            </p>
          )}
          {errors > 0 && (
            <>
              <p>
                {errors} {errors === 1 ? 'linha' : 'linhas'} com erro.
              </p>
              <TechnicalDetails log={upload.error_log} />
            </>
          )}
        </>
      )
    }
    case 'FAILED':
      return (
        <>
          <p>A importação falhou.</p>
          {upload.error_log.trim() !== '' && (
            <TechnicalDetails log={upload.error_log} />
          )}
        </>
      )
    case 'PROCESSING': {
      const known = upload.total_records > 0
      return (
        <>
          <progress
            aria-label="Progresso da importação"
            value={known ? upload.processed_records : undefined}
            max={known ? upload.total_records : undefined}
          />
          {known && (
            <p>
              {upload.processed_records} de {upload.total_records} registros
            </p>
          )}
        </>
      )
    }
    default:
      return <p>Na fila para processamento.</p>
  }
}

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null)
  const [uploadId, setUploadId] = useState<string | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const upload = useUploadStatus(uploadId)

  async function submit() {
    setFormError(null)
    const problem = validateFile(file)
    if (problem !== null || file === null) {
      // Render the error first, so the screen reader finds it on the focused
      // field instead of racing the update.
      flushSync(() => setFileError(problem))
      inputRef.current?.focus()
      return
    }

    setSubmitting(true)
    setUploadId(null)
    try {
      const body = new FormData()
      body.append('file', file)
      const receipt = await request<UploadReceipt>('/upload-csv/', {
        method: 'POST',
        body,
      })
      setUploadId(receipt.upload_id)
    } catch (error) {
      setFormError(sendErrorMessage(error))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className={`glass ${styles.card}`}>
      <h2>Enviar vendas</h2>
      <form
        className={styles.form}
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
      >
        {formError && (
          <p role="alert" className="alert">
            {formError}
          </p>
        )}
        <div className="field">
          <label htmlFor="file">Arquivo CSV</label>
          <input
            ref={inputRef}
            id="file"
            name="file"
            type="file"
            accept=".csv"
            className={`input ${styles.file}`}
            aria-invalid={fileError ? true : undefined}
            aria-describedby={fileError ? 'file-error' : undefined}
            onChange={(event) => {
              setFile(event.target.files?.[0] ?? null)
              setFileError(null)
              setFormError(null)
            }}
          />
          {fileError && (
            <p id="file-error" className="field-error">
              {fileError}
            </p>
          )}
        </div>
        <p className={styles.hint}>
          Não tem um arquivo à mão?{' '}
          <a href="/vendas_exemplo.csv" download>
            Baixar CSV de exemplo
          </a>
        </p>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Enviando...' : 'Enviar'}
        </button>
      </form>
      <div role="status">
        {uploadId && (
          <>
            <p>Arquivo recebido.</p>
            {upload && <ImportProgress upload={upload} />}
          </>
        )}
      </div>
    </section>
  )
}
