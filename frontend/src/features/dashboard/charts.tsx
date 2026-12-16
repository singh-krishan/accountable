import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipContentProps,
} from 'recharts';
import type { NameType, ValueType } from 'recharts/types/component/DefaultTooltipContent';
import type { Dashboard } from '../../api/types';
import { formatMoney, formatMoneyShort } from '../../lib/format';
import styles from './Dashboard.module.css';

const INK_MUTED = 'rgb(7 59 76 / 0.72)';
const GRID = 'rgb(7 59 76 / 0.08)';
const AXIS = { fontFamily: 'JetBrains Mono, monospace', fontSize: 11, fill: INK_MUTED };

type Months = Dashboard['months'];

function MoneyTooltip({ active, payload, label }: TooltipContentProps<ValueType, NameType>) {
  if (!active || !payload?.length) return null;
  return (
    <div className={styles.tooltip}>
      <p className={styles.tooltipLabel}>{label}</p>
      <p className="mono">{formatMoney(Number(payload[0].value))}</p>
    </div>
  );
}

function CountTooltip({ active, payload, label }: TooltipContentProps<ValueType, NameType>) {
  if (!active || !payload?.length) return null;
  return (
    <div className={styles.tooltip}>
      <p className={styles.tooltipLabel}>{label}</p>
      {payload.map((p) => (
        <p key={String(p.dataKey)}>
          <i style={{ background: p.color }} className={styles.tooltipDot} aria-hidden="true" />
          {p.name}: <span className="mono">{p.value}</span>
        </p>
      ))}
    </div>
  );
}

/** Revenue won per month (spec DB-2). Labels the peak and the latest month only. */
export function RevenueLineChart({ months }: { months: Months }) {
  const values = months.map((m) => m.revenue);
  const peak = values.indexOf(Math.max(...values));
  const last = values.length - 1;
  return (
    <div
      className={styles.chart}
      role="img"
      aria-label={`Revenue won by month: ${months.map((m) => `${m.label} ${formatMoney(m.revenue)}`).join(', ')}`}
    >
      <ResponsiveContainer width="100%" height={270}>
        <AreaChart data={months} margin={{ top: 24, right: 16, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#06D6A0" stopOpacity={0.24} />
              <stop offset="1" stopColor="#06D6A0" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={GRID} strokeDasharray="2 4" />
          <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: GRID }} tick={AXIS} />
          <YAxis tickLine={false} axisLine={false} tick={AXIS} tickFormatter={formatMoneyShort} width={52} />
          <Tooltip content={MoneyTooltip} cursor={{ stroke: INK_MUTED, strokeDasharray: '3 3' }} />
          <Area
            type="linear"
            dataKey="revenue"
            name="Revenue won"
            stroke="#06D6A0"
            strokeWidth={2.5}
            fill="url(#revenueFill)"
            dot={({ cx, cy, index }) => (
              // The current month is a solid dot, as in mockup A; the others are hollow.
              <circle
                key={index}
                cx={cx}
                cy={cy}
                r={index === last ? 4.5 : 3.5}
                fill={index === last ? '#06D6A0' : '#fff'}
                stroke="#06D6A0"
                strokeWidth={2}
              />
            )}
            activeDot={{ r: 5, fill: '#06D6A0', stroke: '#fff', strokeWidth: 2 }}
            isAnimationActive={false}
          >
            <LabelList
              dataKey="revenue"
              content={({ x, y, value, index }) =>
                index === peak || index === last ? (
                  <text
                    x={Number(x) + (index === last ? -8 : 0)}
                    y={Number(y) - 12}
                    textAnchor={index === last ? 'end' : 'middle'}
                    className={styles.dataLabel}
                  >
                    {formatMoneyShort(Number(value))}
                  </text>
                ) : null
              }
            />
          </Area>
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Deals won and lost per month (spec DB-3). */
export function WonLostBarChart({ months }: { months: Months }) {
  const max = Math.max(1, ...months.flatMap((m) => [m.won, m.lost]));
  return (
    <div
      className={styles.chart}
      role="img"
      aria-label={`Deals won and lost by month: ${months.map((m) => `${m.label} ${m.won} won, ${m.lost} lost`).join('; ')}`}
    >
      <ResponsiveContainer width="100%" height={270}>
        <BarChart data={months} margin={{ top: 8, right: 4, bottom: 0, left: -16 }} barGap={2} barCategoryGap="22%">
          <CartesianGrid vertical={false} stroke={GRID} strokeDasharray="2 4" />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={{ stroke: GRID }}
            tick={AXIS}
            tickFormatter={(l: string) => l[0]}
            interval={0}
          />
          <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={AXIS} domain={[0, max + 1]} />
          <Tooltip content={CountTooltip} cursor={{ fill: 'rgb(7 59 76 / 0.04)' }} />
          <Legend
            verticalAlign="top"
            align="left"
            height={28}
            iconType="square"
            iconSize={10}
            itemSorter={(item) => (item.value === 'Won' ? 0 : 1)}
            wrapperStyle={{ left: 0, paddingLeft: 0 }}
            formatter={(value) => <span style={{ color: INK_MUTED, fontSize: 12.5 }}>{value}</span>}
          />
          <Bar
            dataKey="won"
            name="Won"
            fill="#06D6A0"
            radius={[4, 4, 0, 0]}
            maxBarSize={12}
            isAnimationActive={false}
          />
          <Bar
            dataKey="lost"
            name="Lost"
            fill="#CDD8DB"
            radius={[4, 4, 0, 0]}
            maxBarSize={12}
            isAnimationActive={false}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
