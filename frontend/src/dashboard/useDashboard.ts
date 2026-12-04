import { useCallback, useEffect, useState } from 'react'
import { fetchDashboard } from './api'
import type { Dashboard, Period } from './api'

type Result = {
  // Which request this result answers (see `key` below)
  key: string
  data: Dashboard | null
  error: boolean
}

export function useDashboard({ from, to }: Period) {
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<Result>({
    key: '',
    data: null,
    error: false,
  })

  // Identifies the request the screen currently wants: period + retry count.
  const key = `${from ?? ''}|${to ?? ''}|${attempt}`

  useEffect(() => {
    // Set by the cleanup below, so an answer to an outdated request is dropped.
    let ignore = false

    fetchDashboard({ from, to }).then(
      (data) => {
        if (!ignore) setResult({ key, data, error: false })
      },
      () => {
        // Keep the last good data: the screen can show it next to the error.
        if (!ignore)
          setResult((previous) => ({ ...previous, key, error: true }))
      },
    )

    return () => {
      ignore = true
    }
  }, [from, to, attempt, key])

  const reload = useCallback(() => setAttempt((count) => count + 1), [])

  // Loading is derived, not stored: the result on screen is older than the
  // request the screen wants until their keys match.
  const loading = result.key !== key

  return {
    data: result.data,
    loading,
    error: !loading && result.error,
    reload,
  }
}
