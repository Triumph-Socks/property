import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { BellRing, KeyRound, Wallet, X } from 'lucide-react';
import { useApp } from '../lib/store';
import {
  TODAY,
  balanceOf,
  dueIso,
  fmtDate,
  fmtRs,
  monthLabel,
  paidOf,
  receiptText,
  recordFor,
  reminderText,
  rentStatus,
  tenantOfUnit,
  totalOf,
  waLink,
  STATUS_SEVERITY,
} from '../lib/engine';
import type { RentStatus } from '../lib/types';
import { Field, Pill, Seg, Sheet, StatusPill, WaIcon } from '../components/ui';

type Filter = 'all' | RentStatus;

export default function Rent() {
  const { state, setTab, focusUnit, setFocusUnit } = useApp();
  const [filter, setFilter] = useState<Filter>('all');
  const [openUnit, setOpenUnit] = useState<string | null>(null);
  const [ledgerOpen, setLedgerOpen] = useState(false);
  const cycle = state.currentCycle;

  useEffect(() => {
    if (focusUnit && state.units.some((u) => u.id === focusUnit)) {
      setOpenUnit(focusUnit);
      setFocusUnit(null);
    }
  }, [focusUnit, state.units, setFocusUnit]);

  const rows = useMemo(
    () =>
      state.units
        .map((u) => {
          const rec = recordFor(state, u.id);
          const t = tenantOfUnit(state, u);
          return {
            u,
            t,
            rec,
            status: (rec ? rentStatus(rec) : 'vacant') as RentStatus,
          };
        })
        .sort((a, b) => STATUS_SEVERITY[a.status] - STATUS_SEVERITY[b.status]),
    [state],
  );

  const counts = {
    all: rows.length,
    overdue: rows.filter((r) => r.status === 'overdue').length,
    partial: rows.filter((r) => r.status === 'partial').length,
    pending: rows.filter((r) => r.status === 'pending').length,
    paid: rows.filter((r) => r.status === 'paid').length,
  };

  const billed = rows.reduce((a, r) => a + (r.rec ? r.rec.billed : 0), 0);
  const collected = rows.reduce((a, r) => a + (r.rec ? paidOf(r.rec) : 0), 0);
  const overdueSum = rows
    .filter((r) => r.status === 'overdue' || r.status === 'partial')
    .reduce((a, r) => a + (r.rec ? balanceOf(r.rec) : 0), 0);
  const filtered = filter === 'all' ? rows : rows.filter((r) => r.status === filter);
  const openRec = openUnit ? recordFor(state, openUnit) : undefined;
  const openUnitObj = state.units.find((u) => u.id === openUnit);
  const openTenant = openUnitObj ? tenantOfUnit(state, openUnitObj) : null;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] font-bold tracking-tight">Rent & key money</h1>
          <p className="text-[13px] text-slate-500">{monthLabel(cycle)} · due by the 15th</p>
        </div>
        <button
          onClick={() => setLedgerOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-paper px-3 py-2 text-[12.5px] font-bold text-pine shadow-sm transition hover:border-fern/45 hover:bg-mint/60 active:scale-95"
        >
          <KeyRound size={14} className="text-fern" /> Deposit ledger
        </button>
      </div>

      {/* summary strip */}
      <div className="mb-4 grid grid-cols-3 gap-2">
        {[
          { label: 'Billed', v: billed, cls: 'text-ink' },
          { label: 'Collected', v: collected, cls: 'text-emerald-700' },
          { label: 'Outstanding', v: overdueSum, cls: overdueSum ? 'text-rose-600' : 'text-ink' },
        ].map((x) => (
          <div key={x.label} className="card px-3 py-2.5">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{x.label}</p>
            <p className={`tnum font-display text-[17px] font-bold leading-tight sm:text-[19px] ${x.cls}`}>{fmtRs(x.v)}</p>
          </div>
        ))}
      </div>

      <div className="mb-3 max-w-lg">
        <Seg
          gid="rent-filter"
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: `All ${counts.all}` },
            { value: 'overdue', label: <span className={counts.overdue ? 'text-rose-600' : ''}>Overdue {counts.overdue}</span> },
            { value: 'partial', label: `Part ${counts.partial}` },
            { value: 'pending', label: `Due ${counts.pending}` },
            { value: 'paid', label: `Paid ${counts.paid}` },
          ]}
        />
      </div>

      <div className="space-y-2.5">
        {filtered.map(({ u, t, rec, status }, i) => (
          <motion.button
            key={u.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04 }}
            onClick={() => setOpenUnit(u.id)}
            className="card flex w-full items-center gap-3 p-3.5 text-left transition hover:border-fern/45 hover:shadow-[0_4px_16px_rgba(18,56,44,0.1)] active:scale-[0.99]"
          >
            <span className={`h-9 w-1.5 shrink-0 rounded-full ${status === 'paid' ? 'bg-emerald-500' : status === 'overdue' ? 'bg-rose-500' : status === 'partial' ? 'bg-sky-500' : status === 'pending' ? 'bg-amber-400' : 'bg-slate-300'}`} />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-[14px] font-bold leading-tight">
                <span className="truncate">{u.name}</span>
                <StatusPill status={status} />
              </p>
              <p className="mt-0.5 truncate text-[11.5px] text-slate-500">
                {t ? `${t.name} · ${t.heads} occupant${t.heads > 1 ? 's' : ''}` : 'Vacant — no active tenancy'}
              </p>
            </div>
            <div className="shrink-0 text-right">
              {rec ? (
                <>
                  <p className="tnum font-display text-[15px] font-bold">
                    {fmtRs(paidOf(rec))}
                    <span className="text-[11px] font-semibold text-slate-400"> / {fmtRs(totalOf(rec))}</span>
                  </p>
                  {rec.utilityCharge > 0 && (
                    <p className="text-[10.5px] font-semibold text-slate-400">incl. {fmtRs(rec.utilityCharge)} utilities</p>
                  )}
                </>
              ) : (
                <p className="tnum font-display text-[15px] font-bold text-slate-400">{fmtRs(u.rent)}<span className="text-[11px]">/mo</span></p>
              )}
            </div>
          </motion.button>
        ))}
      </div>

      {/* invoice sheet */}
      <Sheet
        open={!!openUnitObj}
        onClose={() => {
          setOpenUnit(null);
          setFocusUnit(null);
        }}
        title={openUnitObj ? `${openUnitObj.name} — invoice` : ''}
        subtitle={openUnitObj ? `${monthLabel(cycle)} · ${openTenant?.name ?? 'no tenant'}` : undefined}
        footer={
          openUnitObj &&
          openRec &&
          (balanceOf(openRec) > 0 ? (
            <div className="flex gap-2">
              <a
                href={waLink(reminderText(state, openUnitObj.id))}
                target="_blank"
                rel="noreferrer"
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-emerald-600/25 bg-mint py-3 text-[13.5px] font-bold text-pine transition hover:bg-emerald-100 active:scale-[0.98]"
              >
                <WaIcon /> WhatsApp reminder
              </a>
              <button
                onClick={() => setTab('pulse')}
                className="hidden flex-1 rounded-xl border border-line bg-paper py-3 text-[13.5px] font-bold text-slate-600 transition hover:border-fern/40 active:scale-[0.98] sm:block"
              >
                Back to Pulse
              </button>
            </div>
          ) : (
            <a
              href={waLink(receiptText(state, openUnitObj.id))}
              target="_blank"
              rel="noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-600/25 bg-mint py-3 text-[13.5px] font-bold text-pine transition hover:bg-emerald-100 active:scale-[0.98]"
            >
              <WaIcon /> Send receipt via WhatsApp
            </a>
          ))
        }
      >
        {openUnitObj && openRec && openTenant && <InvoiceBody unitId={openUnitObj.id} />}
        {openUnitObj && !openRec && (
          <div className="rounded-xl border border-dashed border-line bg-mist/50 p-5 text-center">
            <p className="text-[13.5px] font-semibold text-slate-600">No tenancy this cycle</p>
            <p className="mt-1 text-[12px] text-slate-400">Log a payment below to create the {monthLabel(cycle)} invoice for {openUnitObj.name}.</p>
            <div className="mt-3">
              <LogPayment unitId={openUnitObj.id} />
            </div>
          </div>
        )}
      </Sheet>

      <DepositLedgerSheet open={ledgerOpen} onClose={() => setLedgerOpen(false)} />
    </div>
  );
}

function InvoiceBody({ unitId }: { unitId: string }) {
  const { state } = useApp();
  const rec = recordFor(state, unitId);
  const u = state.units.find((x) => x.id === unitId);
  if (!rec || !u) return null;
  const paid = paidOf(rec);
  const total = totalOf(rec);
  const bal = balanceOf(rec);

  return (
    <div className="rounded-xl border border-line bg-white/70">
      <div className="flex items-center justify-between rounded-t-xl border-b border-dashed border-line bg-mist/60 px-4 py-3">
        <div>
          <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-slate-400">Invoice · {monthLabel(rec.month)}</p>
          <p className="font-display text-[15px] font-bold">{u.name} — {u.label}</p>
        </div>
        <StatusPill status={rentStatus(rec)} />
      </div>
      <div className="space-y-1.5 px-4 py-3 text-[13.5px]">
        <p className="flex justify-between">
          <span className="text-slate-500">Monthly rent</span>
          <b className="tnum">{fmtRs(rec.billed)}</b>
        </p>
        <p className="flex justify-between">
          <span className="text-slate-500">Utility share {rec.utilityLabel ? `(${rec.utilityLabel})` : ''}</span>
          <b className="tnum">{fmtRs(rec.utilityCharge)}</b>
        </p>
        <div className="receipt-edge my-2" />
        <p className="flex justify-between text-[14.5px]">
          <span className="font-bold">Total due</span>
          <b className="tnum font-display">{fmtRs(total)}</b>
        </p>
        {rec.payments.map((p) => (
          <p key={p.id} className="flex justify-between text-emerald-700">
            <span className="flex items-center gap-1.5">
              <Wallet size={13} /> {fmtDate(p.date)} · {p.method}
            </span>
            <b className="tnum">−{fmtRs(p.amount)}</b>
          </p>
        ))}
        <div className="receipt-edge my-2" />
        <p className="flex justify-between text-[14.5px]">
          <span className="font-bold">Balance</span>
          <b className={`tnum font-display ${bal > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>{fmtRs(bal)}</b>
        </p>
        {bal > 0 && TODAY > dueIso(rec.month) && (
          <p className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11.5px] font-semibold text-rose-600">
            Past due — was payable by {fmtDate(dueIso(rec.month))}
          </p>
        )}
      </div>
      <div className="border-t border-dashed border-line px-4 py-3.5">
        <p className="label">Log a payment</p>
        <LogPayment unitId={unitId} />
      </div>
    </div>
  );
}

function LogPayment({ unitId }: { unitId: string }) {
  const { state, dispatch, toast } = useApp();
  const rec = recordFor(state, unitId);
  const u = state.units.find((x) => x.id === unitId);
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('Cash');
  const [date, setDate] = useState(TODAY);

  const suggested = rec ? balanceOf(rec) : u?.rent ?? 0;
  const amt = parseInt(amount || '0', 10);

  const submit = () => {
    if (!amt || amt <= 0) {
      toast('Enter a payment amount', 'warn');
      return;
    }
    dispatch({ type: 'PAY_RENT', unitId, month: state.currentCycle, amount: amt, method, date });
    toast(`Payment of ${fmtRs(amt)} recorded`);
    setAmount('');
  };

  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-1.5">
        {suggested > 0 && (
          <button onClick={() => setAmount(String(suggested))} className="tnum rounded-full border border-fern/40 bg-mint px-2.5 py-1 text-[11.5px] font-bold text-pine transition hover:bg-emerald-100 active:scale-95">
            Balance · {fmtRs(suggested)}
          </button>
        )}
        {u && (
          <button onClick={() => setAmount(String(u.rent))} className="tnum rounded-full border border-line bg-white/70 px-2.5 py-1 text-[11.5px] font-bold text-slate-500 transition hover:border-fern/40 active:scale-95">
            Rent only · {fmtRs(u.rent)}
          </button>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <input className="inp tnum" type="number" inputMode="numeric" placeholder="Amount (Rs)" value={amount} onChange={(e) => setAmount(e.target.value)} />
        <select className="inp" value={method} onChange={(e) => setMethod(e.target.value)}>
          {['Cash', 'Bank transfer', 'Mobile pay', 'Cheque'].map((m) => (
            <option key={m}>{m}</option>
          ))}
        </select>
      </div>
      <div className="mt-2 flex gap-2">
        <input className="inp tnum" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <button onClick={submit} className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-fern px-4 py-2.5 text-[13px] font-bold text-emerald-50 shadow-[0_3px_12px_rgba(23,138,91,0.35)] transition hover:bg-emerald-700 active:scale-95">
          <Wallet size={14} /> Record
        </button>
      </div>
    </div>
  );
}

function DepositLedgerSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state } = useApp();
  const rows = state.deposits
    .map((d) => {
      const u = state.units.find((x) => x.id === d.unitId);
      const deducted = d.deductions.reduce((a, x) => a + x.cost, 0);
      return { d, u, deducted, held: Math.max(0, d.collected - deducted - d.refunded) };
    })
    .sort((a, b) => b.held - a.held);
  const totals = rows.reduce(
    (acc, r) => ({ collected: acc.collected + r.d.collected, deducted: acc.deducted + r.deducted, held: acc.held + r.held }),
    { collected: 0, deducted: 0, held: 0 },
  );

  return (
    <Sheet open={open} onClose={onClose} title="Key money ledger" subtitle="Security deposits held across the compound">
      <div className="mb-3 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl border border-line bg-mist/60 py-2.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Collected</p>
          <p className="tnum font-display text-[16px] font-bold">{fmtRs(totals.collected)}</p>
        </div>
        <div className="rounded-xl border border-line bg-mist/60 py-2.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Deducted</p>
          <p className="tnum font-display text-[16px] font-bold text-rose-600">{fmtRs(totals.deducted)}</p>
        </div>
        <div className="rounded-xl border border-emerald-900/15 bg-mint/70 py-2.5">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Held now</p>
          <p className="tnum font-display text-[16px] font-bold text-pine">{fmtRs(totals.held)}</p>
        </div>
      </div>
      <div className="space-y-2">
        {rows.map(({ d, u, deducted, held }) => (
          <div key={d.unitId} className="card flex items-center gap-3 p-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-mint text-pine">
              <KeyRound size={15} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13.5px] font-bold">{u?.name ?? d.unitId}</p>
              <p className="text-[11px] text-slate-400">
                collected {fmtDate(d.collectedOn)}
                {deducted > 0 && <span className="tnum font-semibold text-rose-500"> · −{fmtRs(deducted)} deductions</span>}
                {d.refunded > 0 && <span className="tnum"> · refunded {fmtRs(d.refunded)}</span>}
              </p>
            </div>
            <span className={`tnum font-display text-[15px] font-bold ${held > 0 ? 'text-pine' : 'text-slate-400'}`}>{fmtRs(held)}</span>
          </div>
        ))}
      </div>
      <p className="mt-3 flex items-center gap-1.5 text-[11.5px] text-slate-400">
        <X size={12} /> Deductions are logged per unit from the Units registry.
      </p>
    </Sheet>
  );
}
