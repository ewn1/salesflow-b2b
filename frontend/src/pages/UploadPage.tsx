import { useState } from 'react'
import { request } from '../api/client'
import { useUploadStatus } from '../uploads/useUploadStatus'
import type { UploadStatus } from '../uploads/useUploadStatus'
import styles from './UploadPage.module.css'

type UploadReceipt = { upload_id: string; status: string }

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
  const upload = useUploadStatus(uploadId)

  async function submit() {
    if (!file) return
    const body = new FormData()
    body.append('file', file)
    const receipt = await request<UploadReceipt>('/upload-csv/', {
      method: 'POST',
      body,
    })
    setUploadId(receipt.upload_id)
  }

  return (
    <section className={`glass ${styles.card}`}>
      <h2>Enviar vendas</h2>
      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
      >
        <div className="field">
          <label htmlFor="file">Arquivo CSV</label>
          <input
            id="file"
            name="file"
            type="file"
            accept=".csv"
            className={`input ${styles.file}`}
            onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          />
        </div>
        <button type="submit" className="btn btn-primary">
          Enviar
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
