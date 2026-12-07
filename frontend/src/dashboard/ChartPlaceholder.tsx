import styles from './ChartPanel.module.css'

// Holds the chart's place while its code loads, so the page does not jump
// when the drawing arrives. The height must match the chart's own.
export default function ChartPlaceholder({ height }: { height: number }) {
  return (
    <p className={styles.placeholder} style={{ height }}>
      Carregando gráfico…
    </p>
  )
}
