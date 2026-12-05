import { useId, useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import type { Period } from './api'
import { presetPeriod, validatePeriod, type PresetId } from './periods'
import styles from './PeriodFilter.module.css'

type Selection = PresetId | 'custom'

const PRESETS: { id: PresetId; label: string }[] = [
  { id: 'last30', label: 'Últimos 30 dias' },
  { id: 'last90', label: 'Últimos 90 dias' },
  { id: 'last12m', label: 'Últimos 12 meses' },
  { id: 'all', label: 'Todo o período' },
]

type Props = {
  onChange: (period: Period) => void
}

export default function PeriodFilter({ onChange }: Props) {
  const [selected, setSelected] = useState<Selection>('all')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [error, setError] = useState<string | null>(null)
  const startRef = useRef<HTMLInputElement>(null)
  const errorId = useId()

  function choosePreset(id: PresetId) {
    setSelected(id)
    setFrom('')
    setTo('')
    setError(null)
    onChange(presetPeriod(id, new Date()))
  }

  function applyCustomRange(event: FormEvent) {
    event.preventDefault()

    const problem = validatePeriod(from, to)
    if (problem) {
      // Render the error (and aria-describedby) before moving focus, so a
      // screen reader reads the message together with the field.
      flushSync(() => setError(problem))
      startRef.current?.focus()
      return
    }

    // No dates at all is just the whole period.
    if (!from && !to) {
      choosePreset('all')
      return
    }

    const period: Period = {}
    if (from) period.from = from
    if (to) period.to = to

    setError(null)
    setSelected('custom')
    onChange(period)
  }

  return (
    <fieldset className={styles.filter}>
      <legend className={styles.legend}>Período</legend>

      <div className={styles.presets}>
        {PRESETS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            className={`btn ${selected === id ? 'btn-primary' : ''}`}
            aria-pressed={selected === id}
            onClick={() => choosePreset(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <form className={styles.custom} onSubmit={applyCustomRange} noValidate>
        <div className="field">
          <label htmlFor="period-from">Data inicial</label>
          <input
            id="period-from"
            ref={startRef}
            type="date"
            className={`input ${styles.date}`}
            value={from}
            onChange={(event) => setFrom(event.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
          />
        </div>

        <div className="field">
          <label htmlFor="period-to">Data final</label>
          <input
            id="period-to"
            type="date"
            className={`input ${styles.date}`}
            value={to}
            onChange={(event) => setTo(event.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
          />
        </div>

        <button type="submit" className="btn btn-secondary">
          Aplicar
        </button>

        {error && (
          <p
            id={errorId}
            role="alert"
            className={`field-error ${styles.error}`}
          >
            {error}
          </p>
        )}
      </form>
    </fieldset>
  )
}
