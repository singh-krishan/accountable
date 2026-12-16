import { Link } from 'react-router';
import { useDashboard } from '../../api/hooks';
import type { Activity, Dashboard } from '../../api/types';
import { OverdueBadge, StageBadge } from '../../components/badges';
import { Loaded } from '../../components/states';
import { ActivityIcon, DoneToggle, KindGlyph } from '../../components/Timeline';
import { EmptyState, Panel } from '../../components/ui';
import {
  formatDate,
  formatDateLong,
  formatDateShort,
  formatDateTime,
  formatMoney,
  formatRelative,
} from '../../lib/format';
import { STAGE } from '../../lib/stages';
import { RevenueLineChart, WonLostBarChart } from './charts';
import styles from './Dashboard.module.css';

function greeting(now = new Date()) {
  const h = now.getHours();
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
}

export function DashboardPage() {
  const query = useDashboard();
  return (
    <>
      <header className={styles.head}>
        <div>
          <p className={styles.greeting}>{greeting()}</p>
          <h1>Dashboard</h1>
        </div>
        {query.data && <p className={`${styles.date} mono`}>{formatDateLong(query.data.today)}</p>}
      </header>
      <Loaded query={query} label="dashboard">
        {(data) => <DashboardBody data={data} />}
      </Loaded>
    </>
  );
}

function DashboardBody({ data }: { data: Dashboard }) {
  const t = data.totals;
  const tiles = [
    {
      label: 'Open pipeline',
      value: formatMoney(t.open_value),
      note: `${t.open_count} open ${t.open_count === 1 ? 'deal' : 'deals'} · ${t.late_count} late`,
      accent: 'var(--info)',
    },
    {
      label: 'Expected revenue',
      value: formatMoney(t.expected),
      note: 'Value × probability of close',
      accent: 'var(--secondary)',
    },
    { label: 'Revenue won', value: formatMoney(t.won_value), note: 'Last 12 months', accent: 'var(--primary)' },
    {
      label: 'Deals won',
      value: String(t.won_count),
      note: t.win_rate === null ? 'None closed yet' : `${t.win_rate}% win rate · ${t.lost_count} lost`,
      accent: 'var(--tertiary)',
    },
  ];
  return (
    <>
      <section className={styles.kpis} aria-label="Headline figures">
        {tiles.map((tile) => (
          <div key={tile.label} className={styles.kpi}>
            <p className={styles.kpiLabel}>
              <i style={{ background: tile.accent }} aria-hidden="true" />
              {tile.label}
            </p>
            <p
              className={`${styles.kpiValue} mono`}
              data-testid={`kpi-${tile.label.toLowerCase().replace(/\s+/g, '-')}`}
            >
              {tile.value}
            </p>
            <p className={styles.kpiNote}>{tile.note}</p>
          </div>
        ))}
      </section>

      <div className={styles.twoOne}>
        <Panel
          title="Revenue won"
          sub="By month, last 12 months, USD"
          actions={<span className={`${styles.panelFigure} mono`}>{formatMoney(t.won_value)}</span>}
        >
          <RevenueLineChart months={data.months} />
        </Panel>
        <Panel title="Deals won and lost" sub="By month, last 12 months">
          <WonLostBarChart months={data.months} />
        </Panel>
      </div>

      <Funnel funnel={data.funnel} />

      <div className={styles.half}>
        <FollowUps overdue={data.follow_ups.overdue} upcoming={data.follow_ups.upcoming} />
        <Panel title="Recent activity" sub="Latest across all contacts and deals">
          {data.recent.length === 0 ? (
            <EmptyState>Nothing logged yet.</EmptyState>
          ) : (
            <ul className={styles.list} aria-label="Recent activity">
              {data.recent.map((a) => (
                <li key={a.id} className={styles.item}>
                  <ActivityIcon kind={a.kind} />
                  <div className={styles.itemBody}>
                    {a.kind === 'stage_change' && a.from_stage && a.to_stage ? (
                      <p className={styles.stageLine}>
                        <StageBadge stage={a.from_stage} /> <span className="muted">→</span>{' '}
                        <StageBadge stage={a.to_stage} />
                        <span className="visually-hidden">{a.description}</span>
                      </p>
                    ) : (
                      <p className={styles.itemTitle} title={a.description}>
                        {a.description}
                      </p>
                    )}
                    <p className={styles.itemMeta}>
                      <RecordLink activity={a} />
                    </p>
                  </div>
                  <time
                    className={`${styles.itemDate} mono muted`}
                    dateTime={a.occurred_at}
                    title={formatDateTime(a.occurred_at)}
                  >
                    {formatRelative(a.occurred_at)}
                  </time>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}

function RecordLink({ activity }: { activity: Activity }) {
  if (activity.deal_id) return <Link to={`/deals/${activity.deal_id}`}>{activity.deal_name}</Link>;
  if (activity.contact_id) return <Link to={`/contacts/${activity.contact_id}`}>{activity.contact_name}</Link>;
  return null;
}

function Funnel({ funnel }: { funnel: Dashboard['funnel'] }) {
  const max = funnel[0]?.value || 1;
  const first = funnel[0]?.value ?? 0;
  const won = funnel[funnel.length - 1]?.value ?? 0;
  return (
    <Panel
      title="Sales funnel"
      sub="Value of deals that reached each stage, deals created in the last 12 months, USD"
      actions={
        first > 0 ? (
          <span className={`${styles.panelFigure} mono`}>{Math.round((won / first) * 100)}% of value won</span>
        ) : undefined
      }
    >
      <ol className={styles.funnel} aria-label="Sales funnel">
        {funnel.map((step, i) => {
          const s = STAGE[step.stage];
          const prev = i > 0 ? funnel[i - 1].value : 0;
          return (
            <li key={step.stage} className={styles.fRow}>
              <span className={styles.fName}>
                <i style={{ background: s.color }} aria-hidden="true" />
                {s.label}
              </span>
              <span className={styles.fTrack} aria-hidden="true">
                <span className={styles.fBar} style={{ width: `${(step.value / max) * 100}%`, background: s.color }} />
              </span>
              <span className={`${styles.fVal} mono`}>{formatMoney(step.value)}</span>
              <span className={`${styles.fCount} mono`}>
                {step.count} {step.count === 1 ? 'deal' : 'deals'}
              </span>
              <span className={`${styles.fStep} mono`} title="Share of the previous stage's value">
                {i > 0 && prev > 0 ? `${Math.round((step.value / prev) * 100)}%` : ''}
              </span>
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}

function FollowUps({ overdue, upcoming }: { overdue: Activity[]; upcoming: Activity[] }) {
  const items = [...overdue.map((a) => ({ a, late: true })), ...upcoming.map((a) => ({ a, late: false }))];
  return (
    <Panel title="Follow-ups" sub={`${overdue.length} overdue · ${upcoming.length} in the next 14 days`}>
      {items.length === 0 ? (
        <EmptyState>No follow-ups due. Add a follow-up date when you log an activity.</EmptyState>
      ) : (
        <ul className={styles.list} aria-label="Follow-ups">
          {items.map(({ a, late }) => (
            <li key={a.id} className={styles.item} data-testid="follow-up">
              <DoneToggle activity={a} />
              <div className={styles.itemBody}>
                <p className={styles.itemTitle} title={a.description}>
                  {a.description}
                </p>
                <p className={styles.itemMeta}>
                  <KindGlyph kind={a.kind} />
                  <RecordLink activity={a} />
                </p>
              </div>
              {late && <OverdueBadge />}
              <span
                className={`${styles.itemDate} mono ${late ? styles.isAlert : styles.isInfo}`}
                title={formatDate(a.follow_up_date)}
              >
                {formatDateShort(a.follow_up_date)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
