import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { login, register, type AuthError } from '../auth/authSlice'
import TextField from '../components/TextField'
import { useAppDispatch } from '../hooks'
import styles from './AuthPage.module.css'

type FieldName = 'username' | 'email' | 'password'
type FieldErrors = Partial<Record<FieldName, string>>

const FIELDS: FieldName[] = ['username', 'email', 'password']

// A rejected form comes back as { field: ["message", ...] }. Only the fields
// we show are read, and each field's messages become one sentence.
function readFieldErrors(error: AuthError | undefined): FieldErrors {
  const errors: FieldErrors = {}
  if (error?.status !== 400 || typeof error.data !== 'object' || !error.data) {
    return errors
  }
  const data = error.data as Record<string, unknown>
  for (const field of FIELDS) {
    const messages = data[field]
    if (Array.isArray(messages)) {
      errors[field] = messages.join(' ')
    }
  }
  return errors
}

export default function RegisterPage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const formRef = useRef<HTMLFormElement>(null)

  // After a rejected submit, send the focus to the first invalid field so
  // keyboard and screen reader users land on the problem.
  useEffect(() => {
    formRef.current
      ?.querySelector<HTMLElement>('[aria-invalid="true"]')
      ?.focus()
  }, [fieldErrors])

  async function submit() {
    setFieldErrors({})
    const created = await dispatch(register({ username, email, password }))
    if (!register.fulfilled.match(created)) {
      setFieldErrors(readFieldErrors(created.payload))
      return
    }
    const signedIn = await dispatch(login({ username, password }))
    if (login.fulfilled.match(signedIn)) {
      navigate('/')
    }
  }

  return (
    <section className={`glass ${styles.card}`}>
      <h2>Criar conta</h2>
      <form
        ref={formRef}
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
      >
        <TextField
          id="username"
          label="Usuário"
          type="text"
          autoComplete="username"
          value={username}
          error={fieldErrors.username}
          onChange={setUsername}
        />
        <TextField
          id="email"
          label="E-mail"
          type="email"
          autoComplete="email"
          value={email}
          error={fieldErrors.email}
          onChange={setEmail}
        />
        <TextField
          id="password"
          label="Senha"
          type="password"
          autoComplete="new-password"
          value={password}
          error={fieldErrors.password}
          onChange={setPassword}
        />
        <button type="submit" className="btn btn-primary">
          Criar conta
        </button>
      </form>
      <p className={styles.alternative}>
        <Link to="/login">Já tenho conta</Link>
      </p>
    </section>
  )
}
