import { useState } from 'react'
import { request } from '../api/client'
import styles from './UploadPage.module.css'

type UploadReceipt = { upload_id: string; status: string }

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null)
  const [uploadId, setUploadId] = useState<string | null>(null)

  async function submit() {
    if (!file) {
      return
    }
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
        {uploadId && <p>Arquivo recebido. O processamento começou.</p>}
      </div>
    </section>
  )
}
