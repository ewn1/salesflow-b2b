import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { login, register } from '../auth/authSlice'
import { useAppDispatch } from '../hooks'
import styles from './AuthPage.module.css'

export default function RegisterPage() {
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  async function submit() {
    const created = await dispatch(register({ username, email, password }))
    if (!register.fulfilled.match(created)) {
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
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault()
          void submit()
        }}
      >
        <div className="field">
          <label htmlFor="username">Usuário</label>
          <input
            id="username"
            name="username"
            type="text"
            autoComplete="username"
            className="input"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="email">E-mail</label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            className="input"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="password">Senha</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            className="input"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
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
