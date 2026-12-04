import { NavLink } from 'react-router'
import styles from './MainNav.module.css'

export default function MainNav() {
  return (
    <nav aria-label="Principal">
      <ul className={styles.list}>
        <li>
          <NavLink to="/" end className={`btn ${styles.link}`}>
            Painel
          </NavLink>
        </li>
        <li>
          <NavLink to="/upload" className={`btn ${styles.link}`}>
            Enviar vendas
          </NavLink>
        </li>
      </ul>
    </nav>
  )
}
