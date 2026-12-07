import { lazy, Suspense, useId, useState } from 'react'
import type { MonthlySales } from './api'
import ChartPlaceholder from './ChartPlaceholder'
import { formatCurrency, formatInteger, formatMonthLong } from './format'
import styles from './ChartPanel.module.css'

// Recharts is the heaviest part of the app: load it only when a chart shows.
const MonthlyColumns = lazy(() => import('./MonthlyColumns'))

type Props = {
  // Every month of the period, already filled with zeros where there were no sales.
  months: MonthlySales[]
  // True while a new period loads and these figures are still the old ones.
  busy?: boolean
}

// On a tie the earliest month wins: ">" never replaces an equal value.
function bestMonth(months: MonthlySales[]): MonthlySales {
  return months.reduce((best, row) => (row.revenue > best.revenue ? row : best))
}

export default function MonthlyRevenue({ months, busy = false }: Props) {
  const [asTable, setAsTable] = useState(false)
  const titleId = useId()

  // Hooks first, early return after: hooks must run in the same order always.
  if (months.length === 0) return null

  const best = bestMonth(months)
  const summary =
    best.revenue > 0
      ? `Melhor mês: ${formatMonthLong(best.month)}, com ${formatCurrency(best.revenue)}.`
      : 'Nenhuma venda nos meses do período.'

  return (
    <section
      aria-labelledby={titleId}
      aria-busy={busy}
      className={`glass ${styles.panel} ${busy ? styles.stale : ''}`}
    >
      <div className={styles.header}>
        <h3 id={titleId}>Receita por mês</h3>
        <button
          type="button"
          className="btn"
          onClick={() => setAsTable((current) => !current)}
        >
          {asTable ? 'Ver como gráfico' : 'Ver como tabela'}
        </button>
      </div>

      <p className={styles.summary}>{summary}</p>

      {!asTable && (
        // 280 is the chart's own height (see MonthlyColumns).
        <Suspense fallback={<ChartPlaceholder height={280} />}>
          <MonthlyColumns months={months} />
        </Suspense>
      )}

      {asTable && (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <caption className={styles.hidden}>
              Receita e pedidos por mês
            </caption>
            <thead>
              <tr>
                <th scope="col">Mês</th>
                <th scope="col">Receita</th>
                <th scope="col">Pedidos</th>
              </tr>
            </thead>
            <tbody>
              {months.map((row) => (
                <tr key={row.month}>
                  <th scope="row">{formatMonthLong(row.month)}</th>
                  <td>{formatCurrency(row.revenue)}</td>
                  <td>{formatInteger(row.ordersCount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
