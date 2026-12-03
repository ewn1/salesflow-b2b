type TextFieldProps = {
  id: string
  label: string
  type: 'text' | 'email' | 'password'
  autoComplete: string
  value: string
  error?: string
  onChange: (value: string) => void
}

export default function TextField({
  id,
  label,
  type,
  autoComplete,
  value,
  error,
  onChange,
}: TextFieldProps) {
  const errorId = `${id}-error`

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={id}
        type={type}
        autoComplete={autoComplete}
        className="input"
        value={value}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        onChange={(event) => onChange(event.target.value)}
      />
      {error && (
        <p id={errorId} className="field-error">
          {error}
        </p>
      )}
    </div>
  )
}
