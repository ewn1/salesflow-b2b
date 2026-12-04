import { useEffect, useState } from 'react'
import { request } from '../api/client'
import { POLL_INTERVAL_MS } from './pollInterval'

export type UploadStatus = {
  id: string
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED'
  total_records: number
  processed_records: number
  error_log: string
}

const FINISHED = ['COMPLETED', 'FAILED']

// Polls the status endpoint until the import finishes. Returns null until the
// first answer for the given upload arrives.
export function useUploadStatus(uploadId: string | null) {
  const [upload, setUpload] = useState<UploadStatus | null>(null)

  useEffect(() => {
    if (!uploadId) return

    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined

    async function poll() {
      try {
        const current = await request<UploadStatus>(
          `/upload-csv/${uploadId}/status/`,
        )
        if (cancelled) return
        setUpload(current)
        if (FINISHED.includes(current.status)) return
      } catch {
        if (cancelled) return
      }
      timer = setTimeout(poll, POLL_INTERVAL_MS)
    }

    void poll()

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [uploadId])

  return upload && upload.id === uploadId ? upload : null
}
