import type { ComponentType } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Banknote,
  CalendarDays,
  ChevronRight,
  Clock3,
  FileText,
  Home,
  RotateCcw,
  Wallet,
  Wrench,
  Zap,
} from 'lucide-react';
import { useApp } from '../lib/store';
import { buildAlerts, fmtRsShort } from '../lib/engine';
import type { Alert } from '../lib/engine';
import type { TabId } from '../lib/types';
import { Sheet } from './ui';

interface NavItem {
  id: TabId;
  label: string;
  icon: ComponentType<{ size?: number | string; className?: string }>;
}

export const NAV: NavItem[] = [
  { id: 'pulse', label: 'Pulse', icon: Activity },
  { id: 'units', label: 'Units', icon: Home },
  { id: 'rent', label: 'Rent', icon: Wallet },
  { id: 'bills', label: 'Bills', icon: Zap },
  { id: 'ops', label: 'Ops', icon: Wrench },
  { id: 'lease', label: 'Lease', icon: FileText },
];

const ALERT_ICON: Record<Alert['tone'], ComponentType<{ size?: number | string; className?: string }>> = {
  rose: AlertTriangle,
  amber: AlertCircle,
  sky: Clock3,
  slate: CalendarDays,
};

export function Badge({ count }: { count: number }) {
  if (!count) return null;
  return (
    <span className="absolute -right-0.5 -top-1 flex h-[15px] min-w-[15px] items-center justify-center rounded-full bg-amber-500 px-1 text-[9px] font-bold text-white shadow">
      {count}
    </span>
  );
}

export function TopBar({ onAlerts, alertCount }: { onAlerts: () => void; alertCount: number }) {
  const { state, dispatch, toast } = useApp();
  return (
    <header className="sticky top-0 z-40 border-b border-emerald-900/30 bg-pine-deep text-emerald-50">
      <div
        className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3"
        style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
      >
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-400/15 ring-1 ring-emerald-400/30">
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path d="M3 11.5 12 4l9 7.5" stroke="#34d399" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M6 10v9h12v-9" stroke="#34d399" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M8.5 14.5h2l1-2 1.5 4 1-2h1.5" stroke="#fbbf24" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <div className="leading-none">
            <p className="font-display text-[16.5px] font-bold tracking-tight">
              Estate<span className="text-emerald-400">Pulse</span>
            </p>
            <p className="mt-0.5 text-[10.5px] font-medium tracking-wide text-emerald-200/70">{state.compound.name}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="tnum hidden items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5 text-[11.5px] font-bold text-emerald-200 sm:flex">
            <Banknote size={13} /> cycle {state.currentCycle}
          </span>
          <button
            onClick={onAlerts}
            className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/25 bg-emerald-400/10 transition hover:bg-emerald-400/20 active:scale-90"
            aria-label="Open alerts"
          >
            <AlertTriangle size={16} className="text-emerald-300" />
            {alertCount > 0 && (
              <span className="tnum absolute -right-1 -top-1 flex h-[16px] min-w-[16px] items-center justify-center rounded-full bg-amber-400 px-1 text-[9.5px] font-bold text-amber-950 shadow">
                {alertCount}
              </span>
            )}
          </button>
          <button
            onClick={() => {
              if (window.confirm('Reset all EstatePulse data back to the sample compound?')) {
                dispatch({ type: 'RESET' });
                toast('Sample data restored');
              }
            }}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-400/25 bg-emerald-400/10 text-emerald-300 transition hover:bg-emerald-400/20 active:scale-90"
            aria-label="Reset sample data"
            title="Reset sample data"
          >
            <RotateCcw size={15} />
          </button>
        </div>
      </div>
    </header>
  );
}

export function BottomNav() {
  const { tab, setTab, state } = useApp();
  const alerts = buildAlerts(state);
  const perTab = (id: TabId) => alerts.filter((a) => a.go === id).length;

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-emerald-900/30 bg-pine-deep/95 text-emerald-100 backdrop-blur md:hidden"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
    >
      <div className="grid grid-cols-6">
        {NAV.map((n) => {
          const active = tab === n.id;
          return (
            <button key={n.id} onClick={() => setTab(n.id)} className="relative flex flex-col items-center gap-0.5 py-2" aria-label={n.label}>
              <span className={`relative transition-transform ${active ? 'scale-110' : ''}`}>
                <n.icon size={19} className={active ? 'text-emerald-300' : 'text-emerald-100/45'} />
                {perTab(n.id) > 0 && <Badge count={perTab(n.id)} />}
              </span>
              <span className={`text-[9.5px] font-bold uppercase tracking-wide ${active ? 'text-emerald-200' : 'text-emerald-100/45'}`}>
                {n.label}
              </span>
              {active && <motion.span layoutId="tab-dot" className="absolute top-0.5 h-1 w-6 rounded-full bg-emerald-400" />}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function SideRail() {
  const { tab, setTab, state } = useApp();
  const alerts = buildAlerts(state);
  const perTab = (id: TabId) => alerts.filter((a) => a.go === id).length;

  return (
    <aside className="sticky top-[68px] hidden h-fit w-44 shrink-0 md:block">
      <div className="flex flex-col gap-1">
        {NAV.map((n) => {
          const active = tab === n.id;
          return (
            <button
              key={n.id}
              onClick={() => setTab(n.id)}
              className={`relative flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-[13.5px] font-semibold transition ${
                active
                  ? 'border-emerald-900/20 bg-pine text-emerald-50 shadow-sm'
                  : 'border-transparent text-slate-500 hover:bg-mint/60 hover:text-pine'
              }`}
            >
              <n.icon size={16} className={active ? 'text-emerald-300' : 'text-slate-400'} />
              {n.label}
              {perTab(n.id) > 0 && (
                <span className="tnum ml-auto rounded-full bg-amber-400/90 px-1.5 py-0.5 text-[9.5px] font-bold text-amber-950">
                  {perTab(n.id)}
                </span>
              )}
              {active && <motion.span layoutId="rail-bar" className="absolute -left-px top-2 bottom-2 w-[3px] rounded-full bg-emerald-400" />}
            </button>
          );
        })}
      </div>
      <p className="mt-4 px-3 text-[10.5px] leading-relaxed text-slate-400">
        Local-first · data stays on this device
      </p>
    </aside>
  );
}

export function AlertsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, setTab, setFocusUnit } = useApp();
  const alerts = buildAlerts(state);

  const go = (a: Alert) => {
    if (a.go === 'ops' && a.opsTab) setFocusUnit(a.opsTab);
    if (a.go === 'rent' && a.unitId) setFocusUnit(a.unitId);
    setTab(a.go);
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title="Needs attention" subtitle={`${alerts.length} open items across the compound`}>
      {alerts.length === 0 && (
        <p className="py-8 text-center text-sm text-slate-500">All clear — nothing needs action right now.</p>
      )}
      <div className="space-y-2">
        {alerts.map((a) => {
          const Icon = ALERT_ICON[a.tone];
          return (
            <button
              key={a.id}
              onClick={() => go(a)}
              className="group flex w-full items-center gap-3 rounded-xl border border-line bg-white/60 p-3 text-left transition hover:border-fern/40 hover:bg-mint/50 active:scale-[0.99]"
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${
                  a.tone === 'rose'
                    ? 'bg-rose-50 text-rose-600 border-rose-200'
                    : a.tone === 'amber'
                      ? 'bg-amber-50 text-amber-600 border-amber-200'
                      : a.tone === 'sky'
                        ? 'bg-sky-50 text-sky-600 border-sky-200'
                        : 'bg-slate-100 text-slate-500 border-slate-200'
                }`}
              >
                <Icon size={16} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13.5px] font-bold text-ink">{a.text}</span>
                <span className="block truncate text-[12px] text-slate-500">{a.sub}</span>
              </span>
              {a.amount !== undefined && <span className="tnum shrink-0 text-[12.5px] font-bold">{fmtRsShort(a.amount)}</span>}
              <ChevronRight size={16} className="shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-fern" />
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}
