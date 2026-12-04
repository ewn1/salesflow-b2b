import { NavLink } from 'react-router'
import styles from './MainNav.module.css'

export default function MainNav() {
  return (
    <nav aria-label="Principal" className={styles.nav}>
      <ul className={styles.list}>
        <li>
          <NavLink to="/" end className={`btn btn-primary ${styles.link}`}>
            Painel
          </NavLink>
        </li>
        <li>
          <NavLink to="/upload" className={`btn btn-primary ${styles.link}`}>
            Enviar vendas
          </NavLink>
        </li>
      </ul>
    </nav>
  )
}
