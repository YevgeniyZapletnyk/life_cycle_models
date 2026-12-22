'use client';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  LineChart,
  Line,
} from 'recharts';
import type { StatisticsData } from '@/lib/types';
import { dateLabel } from '@/lib/utils';
const tooltip = {
  background: 'var(--card)',
  border: '1px solid var(--border)',
  borderRadius: 12,
  fontSize: 12,
  color: 'var(--foreground)',
};
export function CaloriesChart({ data }: { data: StatisticsData }) {
  const values = data.daily.map((d) => ({
    ...d,
    calories: d.hasEntries ? Math.round(d.calories) : null,
    label: dateLabel(d.date),
  }));
  return (
    <div
      className="h-60 w-full"
      role="img"
      aria-label="Графік калорій за вибраний період. Точні значення наведені в таблиці на сторінці статистики."
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={values} margin={{ left: -20, right: 10, top: 15, bottom: 0 }}>
          <defs>
            <linearGradient id="calorieFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#8cae73" stopOpacity={0.25} />
              <stop offset="100%" stopColor="#8cae73" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="4 5" vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }}
            minTickGap={24}
            dy={8}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }}
            domain={[
              0,
              (maximum: number) => Math.ceil(Math.max(maximum, data.targets.calories) * 1.1),
            ]}
          />
          <Tooltip contentStyle={tooltip} formatter={(v) => [`${v} ккал`, 'Спожито']} />
          <ReferenceLine y={data.targets.calories} stroke="#b8c6ab" strokeDasharray="5 5" />
          <Area
            isAnimationActive={false}
            type="monotone"
            dataKey="calories"
            stroke="#7e9f63"
            strokeWidth={2.5}
            fill="url(#calorieFill)"
            connectNulls={false}
            dot={{ r: 3, fill: '#7e9f63', stroke: 'var(--card)', strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
export function WeightChart({ data }: { data: StatisticsData['weights'] }) {
  return (
    <div className="h-60" role="img" aria-label="Динаміка ваги">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={data.map((d) => ({ ...d, label: dateLabel(d.date.slice(0, 10)) }))}
          margin={{ left: -20, right: 10, top: 15 }}
        >
          <CartesianGrid strokeDasharray="4 5" vertical={false} stroke="var(--border)" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }}
          />
          <YAxis
            domain={['dataMin - 1', 'dataMax + 1']}
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }}
          />
          <Tooltip contentStyle={tooltip} formatter={(v) => [`${v} кг`, 'Вага']} />
          <Line
            isAnimationActive={false}
            type="monotone"
            dataKey="weight"
            stroke="#a08bbf"
            strokeWidth={2.5}
            dot={{ r: 4 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
