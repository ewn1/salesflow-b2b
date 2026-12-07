import { Outlet } from 'react-router'
import styles from './App.module.css'
import { logout } from './auth/authSlice'
import ThemeToggle from './components/ThemeToggle'
import { useAppDispatch, useAppSelector } from './hooks'
import MainNav from './components/MainNav'
import Logo from './components/Logo'

function App() {
  const dispatch = useAppDispatch()
  const status = useAppSelector((state) => state.auth.status)
  const year = new Date().getFullYear()

  return (
    <div className={styles.shell}>
      <header className={`glass ${styles.header}`}>
        <h1>
          <Logo />
          Sales Flow B2B
        </h1>
        {status === 'authenticated' && <MainNav />}
        <div className={styles.actions}>
          <ThemeToggle />
          {status === 'authenticated' && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => dispatch(logout())}
            >
              Sair
            </button>
          )}
        </div>
      </header>
      <main className={styles.main}>
        <Outlet />
      </main>
      <footer className={`glass ${styles.footer}`}>
        <p>
          © {year} · Sales Flow B2B, projeto de portfólio de Edwim Marciano.
        </p>
        <a
          href="https://github.com/ewn1/salesflow-b2b"
          target="_blank"
          rel="noopener noreferrer"
        >
          Código no GitHub
        </a>
      </footer>
    </div>
  )
}

export default App
