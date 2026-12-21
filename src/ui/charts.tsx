import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export function Sparkline({ data, color }: { data: number[]; color: string }) {
  const points = (data.length ? data : [0, 0]).map((value, index) => ({ index, value }))
  return (
    <div className="h-10 w-20" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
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
}: {
  data: { label: string; income: number; expenses: number }[]
  incomeLabel: string
  expenseLabel: string
  formatMoney: (amount: number) => string
}) {
  return (
    <div className="h-64 w-full min-w-0 overflow-hidden" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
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
          <YAxis tick={{ fill: '#6B7280', fontSize: 12 }} axisLine={false} tickLine={false} width={56} />
          <Tooltip
            formatter={(value, name) => [formatMoney(Number(value ?? 0)), name === 'income' ? incomeLabel : expenseLabel]}
            contentStyle={{ borderRadius: 12, borderColor: '#E5E7EB' }}
          />
          <Area type="monotone" dataKey="income" stroke="#2563EB" fill="url(#incomeFill)" strokeWidth={2.5} isAnimationActive={false} />
          <Area type="monotone" dataKey="expenses" stroke="#10B981" fill="url(#expenseFill)" strokeWidth={2.5} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
