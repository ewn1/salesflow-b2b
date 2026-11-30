import { Link } from 'react-router'
import styles from './AuthPage.module.css'

export default function RegisterPage() {
  return (
    <section className={`glass ${styles.card}`}>
      <h2>Criar conta</h2>
      <form className={styles.form}>
        <div className="field">
          <label htmlFor="username">Usuário</label>
          <input
            id="username"
            name="username"
            type="text"
            autoComplete="username"
            className="input"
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
