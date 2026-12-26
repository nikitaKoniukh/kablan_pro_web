import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { presentMoney } from './primitives'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function localizeMonthLabel(label: string, locale: string): string {
  const match = /^([A-Za-z]{3})\s+(\d{2})$/.exec(label.trim())
  if (!match) return label
  const month = MONTHS.indexOf(match[1])
  if (month < 0) return label
  const year = 2000 + Number(match[2])
  return new Intl.DateTimeFormat(locale, { month: 'short', year: '2-digit' }).format(new Date(year, month, 1))
}

export function axisTicks(values: number[]): number[] {
  const finite = values.filter((value) => Number.isFinite(value))
  const max = Math.max(0, ...finite)
  const min = Math.min(0, ...finite)
  if (max === 0 && min === 0) return [0]
  const span = Math.max(max, Math.abs(min))
  const rough = span / 4
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(rough, Number.MIN_VALUE)))
  const step = Math.ceil(rough / magnitude) * magnitude || 1
  const top = Math.ceil(max / step) * step
  const bottom = Math.floor(min / step) * step
  const ticks: number[] = []
  for (let value = bottom; value <= top + step * 0.01; value += step) ticks.push(Math.round(value))
  if (!ticks.includes(0)) ticks.push(0)
  return [...new Set(ticks)].sort((a, b) => a - b)
}

export function Sparkline({ data, color }: { data: number[]; color: string }) {
  const points = (data.length ? data : [0, 0]).map((value, index) => ({ index, value }))
  const min = Math.min(0, ...points.map((point) => point.value))
  const max = Math.max(0, ...points.map((point) => point.value))
  return (
    <div className="h-8 w-16 shrink-0" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
          <YAxis hide domain={[min, max === min ? min + 1 : max]} />
          <Area type="monotone" dataKey="value" stroke={color} fill={color} fillOpacity={0.16} strokeWidth={2} dot={false} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

export function IncomeExpenseChart({
  data,
  incomeLabel,
  expenseLabel,
  formatMoney,
  locale,
}: {
  data: { label: string; income: number; expenses: number }[]
  incomeLabel: string
  expenseLabel: string
  formatMoney: (amount: number) => string
  locale: string
}) {
  const points = data.map((point) => ({ ...point, label: localizeMonthLabel(point.label, locale) }))
  const ticks = axisTicks(points.flatMap((point) => [point.income, point.expenses]))
  return (
    <div className="h-44 w-full min-w-0 overflow-hidden md:h-64" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#2563EB" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#2563EB" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="expenseFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10B981" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#EEF0F4" vertical={false} />
          <XAxis dataKey="label" interval="preserveStartEnd" minTickGap={28} tick={{ fill: '#6B7280', fontSize: 11 }} axisLine={false} tickLine={false} />
          <YAxis
            ticks={ticks}
            domain={[ticks[0] ?? 0, ticks[ticks.length - 1] ?? 0]}
            allowDecimals={false}
            tick={{ fill: '#6B7280', fontSize: 12 }}
            axisLine={false}
            tickLine={false}
            width={56}
          />
          <Tooltip
            formatter={(value, name) => [presentMoney(formatMoney(Number(value ?? 0))), name === 'income' ? incomeLabel : expenseLabel]}
            contentStyle={{ borderRadius: 12, borderColor: '#E5E7EB' }}
          />
          <Area type="monotone" dataKey="income" stroke="#2563EB" fill="url(#incomeFill)" strokeWidth={2.5} isAnimationActive={false} />
          <Area type="monotone" dataKey="expenses" stroke="#10B981" fill="url(#expenseFill)" strokeWidth={2.5} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
