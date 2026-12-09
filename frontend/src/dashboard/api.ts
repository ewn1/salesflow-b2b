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

// Category, state or segment: one name and its totals. The name is null when
// the CSV left it blank; the screen decides how to call that.
export type GroupSales = {
  name: string | null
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
  categories: GroupSales[]
  states: GroupSales[]
  segments: GroupSales[]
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

// The three grouped endpoints only differ in the name of the label key.
type RawGroup<Key extends string> = Record<Key, string | null> & {
  revenue: string
  orders_count: number
}

function toGroups<Key extends string>(
  rows: RawGroup<Key>[],
  key: Key,
): GroupSales[] {
  return rows.map((row) => ({
    name: row[key],
    revenue: Number(row.revenue),
    ordersCount: row.orders_count,
  }))
}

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

// The requests go out together. If any fails the whole call fails, so
// the screen never shows charts that disagree with each other.
export async function fetchDashboard(period: Period): Promise<Dashboard> {
  const query = queryString(period)
  const [summary, months, categories, states, segments, clients] =
    await Promise.all([
      request<RawSummary>(`/dashboard/summary/${query}`),
      request<RawMonth[]>(`/dashboard/sales-by-month/${query}`),
      request<RawGroup<'category'>[]>(`/dashboard/sales-by-category/${query}`),
      request<RawGroup<'state'>[]>(`/dashboard/sales-by-state/${query}`),
      request<RawGroup<'segment'>[]>(`/dashboard/sales-by-segment/${query}`),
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
    categories: toGroups(categories, 'category'),
    states: toGroups(states, 'state'),
    segments: toGroups(segments, 'segment'),
    clients: clients.map((row) => ({
      clientId: row.client_id,
      name: row.name,
      revenue: Number(row.revenue),
      ordersCount: row.orders_count,
    })),
  }
}
