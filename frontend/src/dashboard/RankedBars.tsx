import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { formatCompactCurrency, formatCurrency, formatInteger } from './format'
import type { RankedItem } from './RankedRevenue'

type Props = {
  // Already ranked, biggest first: the first item is drawn at the top.
  items: RankedItem[]
}

const ROW_HEIGHT = 40
const AXIS_HEIGHT = 30
const AXIS_TICK = { fill: 'var(--text-muted)', fontSize: 12 }

// Long names would be cut by the chart; the table and the tooltip keep the full text.
function shorten(text: string, max = 18): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

export default function RankedBars({ items }: Props) {
  return (
    // The table view holds every value; the drawing is a picture of it.
    <div
      role="img"
      aria-label="Gráfico de barras horizontais, da maior receita para a menor. Use o botão Ver como tabela para ler todos os valores."
    >
      <ResponsiveContainer
        width="100%"
        height={items.length * ROW_HEIGHT + AXIS_HEIGHT}
      >
        <BarChart
          data={items}
          layout="vertical"
          margin={{ top: 0, right: 72, bottom: 0, left: 0 }}
        >
          <CartesianGrid horizontal={false} stroke="var(--border)" />
          <XAxis
            type="number"
            tickFormatter={(value: number) => formatCompactCurrency(value)}
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            type="category"
            dataKey="label"
            tickFormatter={(value: string) => shorten(value)}
            tick={AXIS_TICK}
            tickLine={false}
            axisLine={{ stroke: 'var(--border)' }}
            width={130}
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
            radius={[0, 4, 4, 0]}
            maxBarSize={24}
            isAnimationActive={false}
          >
            <LabelList
              dataKey="revenue"
              position="right"
              fill="var(--text)"
              fontSize={12}
              formatter={(value: unknown) =>
                formatCompactCurrency(Number(value))
              }
            />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
