import { useState } from 'react'
import { request } from '../api/client'
import { useUploadStatus } from '../uploads/useUploadStatus'
import type { UploadStatus } from '../uploads/useUploadStatus'
import styles from './UploadPage.module.css'

type UploadReceipt = { upload_id: string; status: string }

function ImportProgress({ upload }: { upload: UploadStatus }) {
  switch (upload.status) {
    case 'COMPLETED':
      return <p>Importação concluída.</p>
    case 'FAILED':
      return <p>A importação falhou.</p>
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
