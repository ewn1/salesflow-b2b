import { useState } from 'react'
import { Link } from 'react-router'
import type { GroupSales, Period, Summary, TopClient } from '../dashboard/api'
import { formatCurrency, formatInteger } from '../dashboard/format'
import MonthlyRevenue from '../dashboard/MonthlyRevenue'
import PeriodFilter from '../dashboard/PeriodFilter'
import RankedRevenue from '../dashboard/RankedRevenue'
import type { RankedItem } from '../dashboard/RankedRevenue'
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

// What the API calls a group or a client, in the shape the ranking shows.
// A blank name is one group of its own, shown with the given words.
function groupItems(groups: GroupSales[], missing: string): RankedItem[] {
  return groups.map((row) => ({
    // Real names are never empty (the API sends null instead), so '' is safe.
    key: row.name ?? '',
    label: row.name ?? missing,
    revenue: row.revenue,
    ordersCount: row.ordersCount,
  }))
}

function clientItems(clients: TopClient[]): RankedItem[] {
  return clients.map((row) => ({
    key: String(row.clientId),
    label: row.name,
    revenue: row.revenue,
    ordersCount: row.ordersCount,
  }))
}

export default function DashboardPage() {
  const [period, setPeriod] = useState<Period>({})
  const { data, loading, error, reload } = useDashboard(period)

  // No orders at all, or none in the chosen period.
  const isEmpty = data?.summary.ordersCount === 0
  const hasPeriod = Object.values(period).some(Boolean)

  return (
    <div className={styles.page}>
      <h2>Painel</h2>

      <PeriodFilter onChange={setPeriod} />

      {error && (
        <div role="alert" className={`alert ${styles.error}`}>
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

      {data && isEmpty && (
        <div className={`glass ${styles.empty}`}>
          {hasPeriod ? (
            <>
              <p>Nenhuma venda neste período.</p>
              <p className={styles.hint}>
                Escolha outro período para ver os números.
              </p>
            </>
          ) : (
            <>
              <p>Ainda não há vendas no painel.</p>
              <Link to="/upload" className="btn btn-primary">
                Enviar um CSV
              </Link>
            </>
          )}
        </div>
      )}

      {data && !isEmpty && (
        <>
          <SummaryCards summary={data.summary} busy={loading} />
          <MonthlyRevenue months={data.months} busy={loading} />
          <div className={styles.rankings}>
            <RankedRevenue
              title="Receita por categoria"
              labelHeader="Categoria"
              items={groupItems(data.categories, 'Sem categoria')}
              busy={loading}
            />
            <RankedRevenue
              title="Receita por segmento"
              labelHeader="Segmento"
              items={groupItems(data.segments, 'Segmento não informado')}
              busy={loading}
            />
            <RankedRevenue
              title="Receita por região"
              labelHeader="UF"
              items={groupItems(data.states, 'UF não informada')}
              busy={loading}
            />
            <RankedRevenue
              title="Melhores clientes"
              labelHeader="Cliente"
              items={clientItems(data.clients)}
              busy={loading}
            />
          </div>
        </>
      )}
    </div>
  )
}
