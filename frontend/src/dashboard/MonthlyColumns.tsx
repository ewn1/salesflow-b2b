import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { MonthlySales } from './api'
import {
  formatCompactCurrency,
  formatCurrency,
  formatInteger,
  formatMonth,
  formatMonthLong,
} from './format'

type Props = {
  months: MonthlySales[]
}

// Colors come from the theme tokens, so the chart follows the light/dark switch.
const MUTED = 'var(--text-muted)'
const AXIS_TICK = { fill: MUTED, fontSize: 12 }

export default function MonthlyColumns({ months }: Props) {
  return (
    // The table view holds every value; the drawing is a picture of it.
    <div
      role="img"
      aria-label="Gráfico de colunas da receita de cada mês. Use o botão Ver como tabela para ler todos os valores."
    >
      <ResponsiveContainer width="100%" height={280}>
        <BarChart
          data={months}
          margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
        >
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="month"
            tickFormatter={formatMonth}
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={{ stroke: 'var(--border)' }}
            minTickGap={8}
          />
          <YAxis
            tickFormatter={(value: number) => formatCompactCurrency(value)}
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={false}
            width={72}
          />
          <Tooltip
            isAnimationActive={false}
            cursor={{ fill: 'var(--glass-bg)' }}
            contentStyle={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: '0.5rem',
              color: 'var(--text)',
            }}
            labelStyle={{ color: 'var(--text)', fontWeight: 600 }}
            itemStyle={{ color: 'var(--text)' }}
            labelFormatter={(label) => formatMonthLong(String(label))}
            formatter={(value, _name, item) => [
              `${formatCurrency(Number(value))} · ${formatInteger(
                item.payload.ordersCount,
              )} pedidos`,
              'Receita',
            ]}
          />
          <Bar
            dataKey="revenue"
            fill="var(--accent-fill)"
            radius={[4, 4, 0, 0]}
            maxBarSize={24}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
