import type { Summary } from '../dashboard/api'
import { formatCurrency, formatInteger } from '../dashboard/format'
import { useDashboard } from '../dashboard/useDashboard'
import styles from './DashboardPage.module.css'

function SummaryCards({ summary }: { summary: Summary }) {
  return (
    <section aria-label="Resumo do período">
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
  const { data, loading, error, reload } = useDashboard({})

  return (
    <div className={styles.page}>
      <h2>Painel</h2>

      {error && (
        <div role="alert" className={styles.error}>
          <p>Não foi possível carregar os dados do painel.</p>
          <button type="button" className="btn btn-secondary" onClick={reload}>
            Tentar de novo
          </button>
        </div>
      )}

      <div role="status">
        {!data && loading && <p>Carregando dados do painel…</p>}
      </div>

      {data && <SummaryCards summary={data.summary} />}
    </div>
  )
}
