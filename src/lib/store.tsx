import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useState } from 'react';
import type { ReactNode } from 'react';
import type { AppState, Clause, RepairTicket, TaxEntry, TicketStatus, UtilityBill } from './types';
import { seedState } from './data';
import { TODAY, splitShares, uid } from './engine';
import type { TabId } from './types';

const LS_KEY = 'estatepulse:v1';

export type Action =
  | { type: 'PAY_RENT'; unitId: string; month: string; amount: number; method: string; date: string }
  | { type: 'ADD_DEDUCTION'; unitId: string; item: string; cost: number }
  | { type: 'ADD_BILL'; bill: UtilityBill }
  | { type: 'UPDATE_BILL'; bill: UtilityBill }
  | { type: 'APPLY_BILL'; id: string }
  | { type: 'ADD_TICKET'; ticket: RepairTicket }
  | { type: 'TICKET_STATUS'; id: string; status: TicketStatus }
  | { type: 'PAY_TAX'; id: string }
  | { type: 'ADD_TAX'; entry: TaxEntry }
  | { type: 'ADD_LEGAL'; caseId: string; label: string; fee: number; advance: boolean }
  | { type: 'TOGGLE_CLAUSE'; id: string }
  | { type: 'ADD_CLAUSE'; clause: Clause }
  | { type: 'DELETE_CLAUSE'; id: string }
  | { type: 'RESET' };

function reducer(s: AppState, a: Action): AppState {
  switch (a.type) {
    case 'PAY_RENT': {
      const exists = s.rents.some((r) => r.unitId === a.unitId && r.month === a.month);
      const rents = exists
        ? s.rents
        : (() => {
            const u = s.units.find((x) => x.id === a.unitId);
            return [
              ...s.rents,
              { id: uid(), unitId: a.unitId, month: a.month, billed: u?.rent ?? 0, utilityCharge: 0, payments: [] },
            ];
          })();
      return {
        ...s,
        rents: rents.map((r) =>
          r.unitId === a.unitId && r.month === a.month
            ? { ...r, payments: [...r.payments, { id: uid(), date: a.date, amount: a.amount, method: a.method }] }
            : r,
        ),
      };
    }
    case 'ADD_DEDUCTION': {
      const has = s.deposits.some((d) => d.unitId === a.unitId);
      const base = has
        ? s.deposits
        : [...s.deposits, { unitId: a.unitId, collected: 0, collectedOn: TODAY, refunded: 0, deductions: [] }];
      return {
        ...s,
        deposits: base.map((d) =>
          d.unitId === a.unitId
            ? { ...d, deductions: [...d.deductions, { id: uid(), item: a.item, cost: a.cost, date: TODAY }] }
            : d,
        ),
      };
    }
    case 'ADD_BILL':
      return { ...s, bills: [a.bill, ...s.bills] };
    case 'UPDATE_BILL':
      return { ...s, bills: s.bills.map((b) => (b.id === a.bill.id ? a.bill : b)) };
    case 'APPLY_BILL': {
      const bill = s.bills.find((b) => b.id === a.id);
      if (!bill || bill.applied) return s;
      const { shares } = splitShares(bill, s.units, s.tenants);
      const kindLabel = bill.kind === 'electricity' ? 'Power' : bill.kind === 'water' ? 'Water' : 'Waste';
      const rents = s.rents.map((r) => {
        if (r.month !== bill.cycle) return r;
        const share = shares[r.unitId] ?? 0;
        if (!share) return r;
        const label = r.utilityCharge > 0 ? `${r.utilityLabel ?? 'Utilities'} + ${kindLabel.toLowerCase()}` : `${kindLabel} share`;
        return { ...r, utilityCharge: r.utilityCharge + share, utilityLabel: label };
      });
      return {
        ...s,
        rents,
        bills: s.bills.map((b) => (b.id === a.id ? { ...b, applied: true, appliedOn: TODAY } : b)),
      };
    }
    case 'ADD_TICKET':
      return { ...s, tickets: [a.ticket, ...s.tickets] };
    case 'TICKET_STATUS':
      return { ...s, tickets: s.tickets.map((t) => (t.id === a.id ? { ...t, status: a.status } : t)) };
    case 'PAY_TAX':
      return { ...s, taxes: s.taxes.map((t) => (t.id === a.id ? { ...t, status: 'paid', paidOn: TODAY } : t)) };
    case 'ADD_TAX':
      return { ...s, taxes: [...s.taxes, a.entry] };
    case 'ADD_LEGAL':
      return {
        ...s,
        legal: s.legal.map((c) =>
          c.id === a.caseId
            ? {
                ...c,
                stage: a.advance ? Math.min(3, c.stage + 1) : c.stage,
                entries: [...c.entries, { id: uid(), label: a.label, date: TODAY, fee: a.fee }],
              }
            : c,
        ),
      };
    case 'TOGGLE_CLAUSE':
      return {
        ...s,
        activeClauseIds: s.activeClauseIds.includes(a.id)
          ? s.activeClauseIds.filter((x) => x !== a.id)
          : [...s.activeClauseIds, a.id],
      };
    case 'ADD_CLAUSE':
      return { ...s, clauses: [...s.clauses, a.clause], activeClauseIds: [...s.activeClauseIds, a.clause.id] };
    case 'DELETE_CLAUSE':
      return {
        ...s,
        clauses: s.clauses.filter((c) => c.id !== a.id),
        activeClauseIds: s.activeClauseIds.filter((x) => x !== a.id),
      };
    case 'RESET':
      return seedState();
    default:
      return s;
  }
}

function init(): AppState {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.units) && parsed.units.length) {
        return { ...seedState(), ...parsed };
      }
    }
  } catch {
    /* corrupted or unavailable storage — fall back to seed */
  }
  return seedState();
}

interface ToastMsg {
  id: string;
  msg: string;
  tone: 'ok' | 'warn';
}

interface Ctx {
  state: AppState;
  dispatch: (a: Action) => void;
  toasts: ToastMsg[];
  toast: (msg: string, tone?: 'ok' | 'warn') => void;
  tab: TabId;
  setTab: (t: TabId) => void;
  focusUnit: string | null;
  setFocusUnit: (id: string | null) => void;
}

const AppCtx = createContext<Ctx | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, init);
  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const [tab, setTab] = useState<TabId>('pulse');
  const [focusUnit, setFocusUnit] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(state));
    } catch {
      /* storage full or blocked — app keeps working in memory */
    }
  }, [state]);

  const toast = useCallback((msg: string, tone: 'ok' | 'warn' = 'ok') => {
    const id = uid();
    setToasts((t) => [...t, { id, msg, tone }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2800);
  }, []);

  const value = useMemo(
    () => ({ state, dispatch, toasts, toast, tab, setTab, focusUnit, setFocusUnit }),
    [state, toasts, toast, tab, focusUnit],
  );

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp() {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
