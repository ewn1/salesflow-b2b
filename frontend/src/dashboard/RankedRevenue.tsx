import { lazy, Suspense, useId, useState } from 'react'
import ChartPlaceholder from './ChartPlaceholder'
import { formatCurrency, formatInteger } from './format'
import styles from './ChartPanel.module.css'

const RankedBars = lazy(() => import('./RankedBars'))

export type RankedItem = {
  // Stable identity for the list (a category name, a client id as text).
  key: string
  label: string
  revenue: number
  ordersCount: number
}

type Props = {
  title: string
  // Name of the first table column: "Categoria", "Cliente"...
  labelHeader: string
  items: RankedItem[]
  // True while a new period loads and these figures are still the old ones.
  busy?: boolean
}

export default function RankedRevenue({
  title,
  labelHeader,
  items,
  busy = false,
}: Props) {
  const [asTable, setAsTable] = useState(false)
  const titleId = useId()

  // Hooks first, early return after: hooks must run in the same order always.
  if (items.length === 0) return null

  // Rank a copy, never the caller's array. sort() is stable, so equal
  // revenues keep the order they came in.
  const ranked = [...items].sort((a, b) => b.revenue - a.revenue)
  const top = ranked[0]

  return (
    <section
      aria-labelledby={titleId}
      aria-busy={busy}
      className={`glass ${styles.panel} ${busy ? styles.stale : ''}`}
    >
      <div className={styles.header}>
        <h3 id={titleId}>{title}</h3>
        <button
          type="button"
          className="btn"
          onClick={() => setAsTable((current) => !current)}
        >
          {asTable ? 'Ver como gráfico' : 'Ver como tabela'}
        </button>
      </div>

      <p className={styles.summary}>
        {`Maior receita: ${top.label}, com ${formatCurrency(top.revenue)}.`}
      </p>

      {!asTable && (
        // The bars' own height: 40px per row plus the margins (see RankedBars).
        <Suspense
          fallback={<ChartPlaceholder height={ranked.length * 40 + 30} />}
        >
          <RankedBars items={ranked} />
        </Suspense>
      )}

      {asTable && (
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <caption className={styles.hidden}>{title}</caption>
            <thead>
              <tr>
                <th scope="col">{labelHeader}</th>
                <th scope="col">Receita</th>
                <th scope="col">Pedidos</th>
              </tr>
            </thead>
            <tbody>
              {ranked.map((item) => (
                <tr key={item.key}>
                  <th scope="row">{item.label}</th>
                  <td>{formatCurrency(item.revenue)}</td>
                  <td>{formatInteger(item.ordersCount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
