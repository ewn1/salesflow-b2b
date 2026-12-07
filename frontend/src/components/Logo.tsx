import styles from './Logo.module.css'

// The Sales Flow mark: rising bars, the last one highlighted. It is purely
// decorative, since the app name beside it is the accessible text.
export default function Logo() {
  return (
    <svg
      className={styles.logo}
      width="28"
      height="28"
      viewBox="0 0 32 32"
      aria-hidden="true"
    >
      <rect className={styles.bar} x="5" y="17" width="6" height="10" rx="2" />
      <rect className={styles.bar} x="13" y="11" width="6" height="16" rx="2" />
      <rect className={styles.peak} x="21" y="5" width="6" height="22" rx="2" />
    </svg>
  )
}
