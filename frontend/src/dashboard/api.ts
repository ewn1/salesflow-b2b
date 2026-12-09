import { request } from '../api/client'
import { fillMonths } from './months'

// A period is optional on both ends: no limits means "all time".
export type Period = { from?: string; to?: string }

export type Summary = {
  revenue: number
  ordersCount: number
  averageTicket: number
  activeClients: number
}

export type MonthlySales = {
  month: string
  revenue: number
  ordersCount: number
}

export type CategorySales = {
  category: string
  revenue: number
  ordersCount: number
}

export type TopClient = {
  clientId: number
  name: string
  revenue: number
  ordersCount: number
}

export type Dashboard = {
  summary: Summary
  months: MonthlySales[]
  categories: CategorySales[]
  clients: TopClient[]
}

// What the API sends: snake_case keys and money as strings like "1234.50".
type RawSummary = {
  revenue: string
  orders_count: number
  average_ticket: string
  active_clients: number
}

type RawMonth = { month: string; revenue: string; orders_count: number }
type RawCategory = { category: string; revenue: string; orders_count: number }
type RawClient = {
  client_id: number
  name: string
  revenue: string
  orders_count: number
}

const TOP_CLIENTS_LIMIT = 10

function queryString(period: Period, extra: Record<string, string> = {}) {
  const params = new URLSearchParams(extra)
  if (period.from) params.set('order_date_after', period.from)
  if (period.to) params.set('order_date_before', period.to)
  const text = params.toString()
  return text ? `?${text}` : ''
}

// The four requests go out together. If any fails the whole call fails, so
// the screen never shows charts that disagree with each other.
export async function fetchDashboard(period: Period): Promise<Dashboard> {
  const [summary, months, categories, clients] = await Promise.all([
    request<RawSummary>(`/dashboard/summary/${queryString(period)}`),
    request<RawMonth[]>(`/dashboard/sales-by-month/${queryString(period)}`),
    request<RawCategory[]>(
      `/dashboard/sales-by-category/${queryString(period)}`,
    ),
    request<RawClient[]>(
      `/dashboard/top-clients/${queryString(period, {
        limit: String(TOP_CLIENTS_LIMIT),
      })}`,
    ),
  ])

  // The only place that knows the server format: everything past here is
  // camelCase with real numbers.
  return {
    summary: {
      revenue: Number(summary.revenue),
      ordersCount: summary.orders_count,
      averageTicket: Number(summary.average_ticket),
      activeClients: summary.active_clients,
    },
    months: fillMonths(
      months.map((row) => ({
        month: row.month,
        revenue: Number(row.revenue),
        ordersCount: row.orders_count,
      })),
      period,
    ),
    categories: categories.map((row) => ({
      category: row.category,
      revenue: Number(row.revenue),
      ordersCount: row.orders_count,
    })),
    clients: clients.map((row) => ({
      clientId: row.client_id,
      name: row.name,
      revenue: Number(row.revenue),
      ordersCount: row.orders_count,
    })),
  }
}
