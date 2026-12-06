import { useState } from 'react'
import type { Period, Summary } from '../dashboard/api'
import { formatCurrency, formatInteger } from '../dashboard/format'
import MonthlyRevenue from '../dashboard/MonthlyRevenue'
import PeriodFilter from '../dashboard/PeriodFilter'
import { useDashboard } from '../dashboard/useDashboard'
import styles from './DashboardPage.module.css'

function SummaryCards({ summary, busy }: { summary: Summary; busy: boolean }) {
  return (
    <section
      aria-label="Resumo do período"
      aria-busy={busy}
      className={`${styles.summary} ${busy ? styles.stale : ''}`}
    >
      <dl className={styles.cards}>
        <div className={`glass ${styles.card} ${styles.hero}`}>
          <dt>Receita</dt>
          <dd>{formatCurrency(summary.revenue)}</dd>
        </div>
        <div className={`glass ${styles.card}`}>
          <dt>Pedidos</dt>
          <dd>{formatInteger(summary.ordersCount)}</dd>
        </div>
        <div className={`glass ${styles.card}`}>
          <dt>Ticket médio</dt>
          <dd>{formatCurrency(summary.averageTicket)}</dd>
        </div>
        <div className={`glass ${styles.card}`}>
          <dt>Clientes ativos</dt>
          <dd>{formatInteger(summary.activeClients)}</dd>
        </div>
      </dl>
    </section>
  )
}

export default function DashboardPage() {
  const [period, setPeriod] = useState<Period>({})
  const { data, loading, error, reload } = useDashboard(period)

  return (
    <div className={styles.page}>
      <h2>Painel</h2>

      <PeriodFilter onChange={setPeriod} />

      {error && (
        <div role="alert" className={styles.error}>
          <p>Não foi possível carregar os dados do painel.</p>
          <button type="button" className="btn btn-secondary" onClick={reload}>
            Tentar de novo
          </button>
        </div>
      )}

      <div role="status">
        {loading && (
          <p>
            {data
              ? 'Atualizando dados do painel…'
              : 'Carregando dados do painel…'}
          </p>
        )}
      </div>

      {data && <SummaryCards summary={data.summary} busy={loading} />}
      {data && <MonthlyRevenue months={data.months} busy={loading} />}
    </div>
  )
}
