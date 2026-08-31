import type { ComponentType } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  AlertTriangle,
  Banknote,
  CalendarDays,
  ChevronRight,
  Clock3,
  Gavel,
  Hammer,
  KeyRound,
  Landmark,
  TrendingDown,
  TrendingUp,
  Wallet,
  Wrench,
  Zap,
} from 'lucide-react';
import { useApp } from '../lib/store';
import {
  activityFeed,
  buildAlerts,
  dueIso,
  fmtDate,
  fmtRs,
  fmtRsShort,
  monthLabel,
  monthStats,
  netSeries,
  paidOf,
  rentStatus,
  tenantOfUnit,
  STATUS_SEVERITY,
} from '../lib/engine';
import type { Alert } from '../lib/engine';
import { Donut, Pill, SectionHead, Spark, StackedBar, STATUS_META, useCountUp } from '../components/ui';
import type { TabId } from '../lib/types';

const ALERT_ICON: Record<Alert['tone'], ComponentType<{ size?: number | string; className?: string }>> = {
  rose: AlertTriangle,
  amber: AlertCircle,
  sky: Clock3,
  slate: CalendarDays,
};
const ALERT_TONE: Record<Alert['tone'], string> = {
  rose: 'bg-rose-50 text-rose-600 border-rose-200',
  amber: 'bg-amber-50 text-amber-600 border-amber-200',
  sky: 'bg-sky-50 text-sky-600 border-sky-200',
  slate: 'bg-slate-100 text-slate-500 border-slate-200',
};

function Card({ children, className = '', delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay, ease: 'easeOut' }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export default function Dashboard() {
  const { state, setTab, setFocusUnit } = useApp();
  const st = monthStats(state);
  const series = netSeries(state);
  const alerts = buildAlerts(state);
  const feed = activityFeed(state);

  const net = useCountUp(st.net, 1100);
  const prev = series[series.length - 2]?.net ?? st.net;
  const delta = prev ? ((st.net - prev) / prev) * 100 : 0;

  const tenanted = state.units.filter((u) => u.tenantId).length;
  const occPct = Math.round((tenanted / state.units.length) * 100);
  const depositsHeld = state.deposits.reduce(
    (a, d) => a + Math.max(0, d.collected - d.refunded - d.deductions.reduce((x, y) => x + y.cost, 0)),
    0,
  );
  const unapplied = state.bills.filter((b) => b.cycle === state.currentCycle && !b.applied).reduce((a, b) => a + b.total, 0);

  const rows = [...state.units]
    .map((u) => {
      const rec = state.rents.find((r) => r.unitId === u.id && r.month === state.currentCycle);
      return { u, rec, st: rec ? rentStatus(rec) : ('vacant' as const) };
    })
    .sort((a, b) => STATUS_SEVERITY[a.st] - STATUS_SEVERITY[b.st]);

  const goAlert = (a: Alert) => {
    if (a.go === 'ops' && a.opsTab) setFocusUnit(a.opsTab);
    if (a.go === 'rent' && a.unitId) setFocusUnit(a.unitId);
    setTab(a.go as TabId);
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
      {/* ---- true net ledger ---- */}
      <Card delay={0.02} className="md:col-span-8">
        <div className="relative overflow-hidden rounded-[1.15rem] border border-emerald-900/40 bg-pine-deep p-5 text-emerald-50 shadow-[0_10px_30px_rgba(12,42,32,0.28)]">
          <div className="pointer-events-none absolute inset-0 bg-dots-light" />
          <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-emerald-500/15 blur-3xl" />
          <div className="relative">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-300/90">True net revenue</p>
              <span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-1 text-[11px] font-bold text-emerald-200">
                {monthLabel(state.currentCycle)}
              </span>
            </div>
            <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="tnum font-display text-[38px] font-bold leading-none tracking-tight sm:text-[46px]">{fmtRs(net)}</p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <span
                    className={`tnum inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-bold ${
                      delta >= 0 ? 'bg-emerald-400/15 text-emerald-300' : 'bg-rose-400/15 text-rose-300'
                    }`}
                  >
                    {delta >= 0 ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                    {delta >= 0 ? '+' : ''}
                    {delta.toFixed(1)}% vs {series[series.length - 2]?.label ?? 'last mo.'}
                  </span>
                  <span className="text-[12px] text-emerald-200/70">
                    gross {fmtRsShort(st.collected)} collected · {fmtRsShort(st.outstanding)} outstanding
                  </span>
                </div>
              </div>
              <div className="w-full rounded-xl bg-emerald-50/[0.06] p-2 ring-1 ring-emerald-400/15 sm:w-[280px]">
                <Spark values={series.map((p) => p.net)} labels={series.map((p) => p.label)} height={84} />
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-emerald-400/15 pt-4 sm:grid-cols-4">
              {[
                { icon: Banknote, label: 'Gross collected', v: st.collected, cls: 'text-emerald-300', sign: '' },
                { icon: Zap, label: 'Utility subsidy', v: st.subsidy, cls: 'text-amber-300', sign: '−' },
                { icon: Hammer, label: 'Repairs (done)', v: st.repairs, cls: 'text-rose-300', sign: '−' },
                { icon: Landmark, label: 'Taxes & waste', v: st.taxes, cls: 'text-sky-300', sign: '−' },
              ].map((x) => (
                <div key={x.label} className="rounded-lg bg-emerald-50/[0.05] px-2.5 py-2">
                  <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-emerald-200/60">
                    <x.icon size={12} className={x.cls} /> {x.label}
                  </p>
                  <p className="tnum mt-1 font-display text-[15px] font-bold">
                    <span className={x.cls}>{x.sign}</span>
                    {fmtRs(x.v)}
                  </p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-[11px] text-emerald-200/50">
              Net = gross rent collected − (utility subsidies + repairs + local taxes + waste fees)
            </p>
          </div>
        </div>
      </Card>

      {/* ---- needs attention ---- */}
      <Card delay={0.08} className="md:col-span-4">
        <div className="card h-full p-4">
          <SectionHead
            title="Needs attention"
            right={<Pill tone={alerts.length ? 'rose' : 'emerald'}>{alerts.length} open</Pill>}
          />
          <div className="space-y-2">
            {alerts.slice(0, 5).map((a, i) => {
              const Icon = ALERT_ICON[a.tone];
              return (
                <motion.button
                  key={a.id}
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.15 + i * 0.05 }}
                  onClick={() => goAlert(a)}
                  className="group flex w-full items-center gap-2.5 rounded-xl border border-line bg-white/60 p-2.5 text-left transition hover:border-fern/40 hover:bg-mint/50 active:scale-[0.99]"
                >
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${ALERT_TONE[a.tone]}`}>
                    <Icon size={15} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-bold leading-tight text-ink">{a.text}</span>
                    <span className="block truncate text-[11.5px] text-slate-500">{a.sub}</span>
                  </span>
                  {a.amount !== undefined && <span className="tnum shrink-0 text-[12px] font-bold text-ink">{fmtRsShort(a.amount)}</span>}
                  <ChevronRight size={15} className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-fern" />
                </motion.button>
              );
            })}
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[
              { icon: Wallet, label: 'Log rent', tab: 'rent' as TabId },
              { icon: Zap, label: 'Split bill', tab: 'bills' as TabId },
              { icon: Wrench, label: 'New ticket', tab: 'ops' as TabId },
            ].map((q) => (
              <button
                key={q.label}
                onClick={() => setTab(q.tab)}
                className="flex flex-col items-center gap-1 rounded-xl border border-dashed border-line bg-mist/50 py-2.5 text-[11px] font-bold text-slate-500 transition hover:border-fern/50 hover:bg-mint/50 hover:text-pine active:scale-95"
              >
                <q.icon size={16} className="text-fern" />
                {q.label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* ---- collection ---- */}
      <Card delay={0.12} className="md:col-span-4">
        <div className="card h-full p-4">
          <SectionHead title="Rent collection" hint={monthLabel(state.currentCycle)} />
          <div className="flex items-baseline justify-between">
            <p className="tnum font-display text-[24px] font-bold tracking-tight">
              {Math.round((st.collected / Math.max(1, st.billed)) * 100)}%
            </p>
            <p className="tnum text-[12px] text-slate-500">
              {fmtRsShort(st.collected)} of {fmtRsShort(st.billed)} billed
            </p>
          </div>
          <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-200/80">
            <motion.div
              className="h-full rounded-full bg-fern"
              initial={{ width: 0 }}
              animate={{ width: `${(st.collected / Math.max(1, st.billed)) * 100}%` }}
              transition={{ duration: 0.9, delay: 0.2, ease: 'easeOut' }}
            />
          </div>
          <div className="mt-3 space-y-1">
            {rows.map(({ u, rec, st: s }) => {
              const t = tenantOfUnit(state, u);
              const meta = STATUS_META[s];
              return (
                <button
                  key={u.id}
                  onClick={() => {
                    setFocusUnit(u.id);
                    setTab('rent');
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-1.5 py-1.5 text-left transition hover:bg-mint/50"
                >
                  <span className={`h-2 w-2 shrink-0 rounded-full ${s === 'paid' ? 'bg-emerald-500' : s === 'overdue' ? 'bg-rose-500' : s === 'partial' ? 'bg-sky-500' : s === 'pending' ? 'bg-amber-400' : 'bg-slate-300'}`} />
                  <span className="min-w-0 flex-1 truncate text-[12.5px] font-semibold text-ink">
                    {u.name} <span className="font-normal text-slate-400">· {t ? t.name : 'vacant'}</span>
                  </span>
                  <span className="tnum text-[11.5px] font-bold text-slate-600">
                    {rec ? `${fmtRsShort(paidOf(rec))}/${fmtRsShort(rec.billed)}` : fmtRsShort(u.rent)}
                  </span>
                  <span className={`text-[9.5px] font-bold uppercase tracking-wide ${meta.tone === 'emerald' ? 'text-emerald-600' : meta.tone === 'rose' ? 'text-rose-600' : meta.tone === 'amber' ? 'text-amber-600' : meta.tone === 'sky' ? 'text-sky-600' : 'text-slate-400'}`}>
                    {meta.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </Card>

      {/* ---- occupancy & deposits ---- */}
      <Card delay={0.16} className="md:col-span-4">
        <div className="card flex h-full items-center gap-4 p-4">
          <Donut pct={occPct} size={118}>
            <p className="tnum font-display text-[22px] font-bold leading-none">{tenanted}/{state.units.length}</p>
            <p className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">let</p>
          </Donut>
          <div className="min-w-0 flex-1 space-y-2">
            <SectionHead title="Occupancy & deposits" />
            <p className="text-[12.5px] leading-snug text-slate-500">
              {state.units.length - tenanted} unit vacant —{' '}
              {state.units.filter((u) => !u.tenantId).map((u) => u.name).join(', ') || 'none'} ({fmtRsShort(state.units.find((u) => !u.tenantId)?.rent ?? 0)}/mo lost).
            </p>
            <div className="flex items-center gap-2 rounded-lg border border-line bg-mist/60 px-2.5 py-2">
              <KeyRound size={15} className="shrink-0 text-fern" />
              <div className="min-w-0">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">Key money held</p>
                <p className="tnum font-display text-[15px] font-bold leading-tight">{fmtRs(depositsHeld)}</p>
              </div>
            </div>
            <button
              onClick={() => {
                const v = state.units.find((u) => !u.tenantId);
                if (v) setFocusUnit(v.id);
                setTab('units');
              }}
              className="text-[12px] font-bold text-fern transition hover:text-emerald-800"
            >
              Open unit registry →
            </button>
          </div>
        </div>
      </Card>

      {/* ---- outflow mix ---- */}
      <Card delay={0.2} className="md:col-span-4">
        <div className="card h-full p-4">
          <SectionHead title="Where the money went" hint="Deductions from gross, this cycle" />
          <StackedBar
            parts={[
              { value: st.subsidy || 0.001, color: '#f59e0b', label: 'Utility subsidy' },
              { value: st.repairs || 0.001, color: '#f43f5e', label: 'Repairs' },
              { value: st.taxes || 0.001, color: '#0ea5e9', label: 'Taxes & waste' },
            ]}
          />
          <div className="mt-3 space-y-1.5 border-t border-dashed border-line pt-3 text-[12px]">
            <p className="flex justify-between">
              <span className="text-slate-500">Utility pass-through billed to tenants</span>
              <b className="tnum">{fmtRs(st.utilBilled)}</b>
            </p>
            <p className="flex justify-between">
              <span className="text-slate-500">Master bills awaiting split</span>
              <b className={`tnum ${unapplied ? 'text-amber-600' : 'text-emerald-700'}`}>{fmtRs(unapplied)}</b>
            </p>
          </div>
        </div>
      </Card>

      {/* ---- activity ---- */}
      <Card delay={0.24} className="md:col-span-12">
        <div className="card p-4">
          <SectionHead title="Compound ledger" hint="Latest payments, repairs, legal & billing activity" />
          <div className="grid gap-x-6 sm:grid-cols-2">
            {feed.map((a, i) => {
              const Icon = a.icon === 'pay' ? Banknote : a.icon === 'tool' ? Hammer : a.icon === 'scale' ? Gavel : a.icon === 'tax' ? Landmark : Zap;
              const tone = a.icon === 'pay' ? 'bg-mint text-fern' : a.icon === 'tool' ? 'bg-slate-100 text-slate-500' : a.icon === 'scale' ? 'bg-amber-50 text-amber-600' : 'bg-sky-50 text-sky-600';
              return (
                <motion.div
                  key={a.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25 + i * 0.04 }}
                  className="flex items-center gap-3 border-b border-dashed border-line/80 py-2.5 last:border-0"
                >
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tone}`}>
                    <Icon size={15} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-semibold text-ink">{a.text}</p>
                    <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">{fmtDate(a.date)}</p>
                  </div>
                  {a.amount !== undefined && <span className="tnum shrink-0 text-[12.5px] font-bold text-pine">{fmtRs(a.amount)}</span>}
                </motion.div>
              );
            })}
          </div>
          <p className="mt-2 text-[11px] text-slate-400">Rent due by the 15th · today is {fmtDate(dueIso(state.currentCycle))}</p>
        </div>
      </Card>
    </div>
  );
}
