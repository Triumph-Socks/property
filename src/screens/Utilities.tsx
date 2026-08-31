import { useState } from 'react';
import type { ComponentType } from 'react';
import { motion } from 'framer-motion';
import { Check, ChevronRight, ClipboardCheck, Droplets, Equal, Gauge, Percent, Plus, Trash2, Users, Zap } from 'lucide-react';
import { useApp } from '../lib/store';
import { TODAY, fmtDate, fmtRs, monthLabel, splitShares, uid } from '../lib/engine';
import type { BillKind, SplitMethod, UtilityBill } from '../lib/types';
import { Field, Pill, Seg, Sheet } from '../components/ui';

const KIND_META: Record<BillKind, { label: string; icon: ComponentType<{ size?: number | string; className?: string }>; tone: string }> = {
  electricity: { label: 'Electricity', icon: Zap, tone: 'bg-amber-50 text-amber-600 border-amber-200' },
  water: { label: 'Water', icon: Droplets, tone: 'bg-sky-50 text-sky-600 border-sky-200' },
  waste: { label: 'Trash / Waste', icon: Trash2, tone: 'bg-slate-100 text-slate-500 border-slate-300' },
};

export default function Utilities() {
  const { state } = useApp();
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const cycle = state.currentCycle;

  const current = state.bills.filter((b) => b.cycle === cycle);
  const past = state.bills.filter((b) => b.cycle !== cycle);
  const pendingTotal = current.filter((b) => !b.applied).reduce((a, b) => a + b.total, 0);
  const billedToTenants = state.rents.filter((r) => r.month === cycle).reduce((a, r) => a + r.utilityCharge, 0);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] font-bold tracking-tight">Utility bill splitter</h1>
          <p className="text-[13px] text-slate-500">
            Master bills → per-unit shares, appended to {monthLabel(cycle)} invoices
          </p>
        </div>
        <button
          onClick={() => setAdding(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-pine px-3.5 py-2 text-[12.5px] font-bold text-emerald-50 shadow transition hover:bg-pine-deep active:scale-95"
        >
          <Plus size={14} /> Add master bill
        </button>
      </div>

      <div className="mb-4 flex flex-wrap gap-2">
        <Pill tone={pendingTotal ? 'amber' : 'emerald'} dot>
          {pendingTotal ? `${fmtRs(pendingTotal)} awaiting split` : 'all bills allocated'}
        </Pill>
        <Pill tone="pine">billed to tenants · {fmtRs(billedToTenants)}</Pill>
      </div>

      <p className="label">{monthLabel(cycle)} · {current.length} bills</p>
      <div className="mb-5 space-y-2.5">
        {current.map((b, i) => (
          <BillRow key={b.id} bill={b} onOpen={() => setOpenId(b.id)} delay={i * 0.05} />
        ))}
        {current.length === 0 && (
          <div className="card p-6 text-center text-[13px] text-slate-500">No master bills recorded for this cycle yet.</div>
        )}
      </div>

      {past.length > 0 && (
        <>
          <p className="label">Earlier cycles</p>
          <div className="space-y-2.5">
            {past.map((b) => (
              <BillRow key={b.id} bill={b} onOpen={() => setOpenId(b.id)} />
            ))}
          </div>
        </>
      )}

      <BillSheet billId={openId} onClose={() => setOpenId(null)} />
      <AddBillSheet open={adding} onClose={() => setAdding(false)} />
    </div>
  );
}

function BillRow({ bill, onOpen, delay = 0 }: { bill: UtilityBill; onOpen: () => void; delay?: number }) {
  const meta = KIND_META[bill.kind];
  const Icon = meta.icon;
  return (
    <motion.button
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      onClick={onOpen}
      className="card flex w-full items-center gap-3 p-3.5 text-left transition hover:border-fern/45 hover:shadow-[0_4px_16px_rgba(18,56,44,0.1)] active:scale-[0.99]"
    >
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${meta.tone}`}>
        <Icon size={18} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-bold leading-tight">
          {meta.label} · {monthLabel(bill.cycle)}
        </p>
        <p className="text-[11.5px] text-slate-500">
          {bill.note || 'Master bill'} · common deduction {fmtRs(bill.commonDeduct)}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="tnum font-display text-[15px] font-bold">{fmtRs(bill.total)}</p>
        {bill.applied ? (
          <span className="flex items-center justify-end gap-1 text-[11px] font-bold text-emerald-600">
            <Check size={12} /> applied {bill.appliedOn ? fmtDate(bill.appliedOn) : ''}
          </span>
        ) : (
          <Pill tone="amber" dot>draft</Pill>
        )}
      </div>
      <ChevronRight size={16} className="shrink-0 text-slate-300" />
    </motion.button>
  );
}

function BillSheet({ billId, onClose }: { billId: string | null; onClose: () => void }) {
  const { state, dispatch, toast } = useApp();
  const source = state.bills.find((b) => b.id === billId);
  const [draft, setDraft] = useState<UtilityBill | null>(null);
  const [key, setKey] = useState<string | null>(null);

  if (billId && source && key !== billId) {
    setKey(billId);
    setDraft({ ...source, readings: { ...source.readings }, percents: { ...source.percents } });
  }
  if (!billId && key !== null) {
    setKey(null);
    setDraft(null);
  }

  const bill = draft && billId ? draft : null;
  const preview = bill ? splitShares(bill, state.units, state.tenants) : null;
  const occupied = state.units.filter((u) => u.tenantId);
  const meta = bill ? KIND_META[bill.kind] : null;
  const Icon = meta?.icon ?? Zap;

  const set = (patch: Partial<UtilityBill>) => setDraft((d) => (d ? { ...d, ...patch } : d));

  const save = () => {
    if (!bill) return;
    dispatch({ type: 'UPDATE_BILL', bill });
    toast('Bill draft saved');
  };

  const apply = () => {
    if (!bill) return;
    dispatch({ type: 'UPDATE_BILL', bill });
    dispatch({ type: 'APPLY_BILL', id: bill.id });
    toast('Shares appended to rent invoices');
    onClose();
  };

  return (
    <Sheet
      open={!!billId}
      onClose={onClose}
      title={bill && meta ? `${meta.label} master bill` : 'Master bill'}
      subtitle={bill ? `${monthLabel(bill.cycle)} · split by ${preview?.basisLabel}` : undefined}
      footer={
        bill && !bill.applied ? (
          <div className="flex gap-2">
            <button onClick={save} className="flex-1 rounded-xl border border-line bg-paper py-3 text-[13.5px] font-bold text-slate-600 transition hover:border-fern/40 active:scale-[0.98]">
              Save draft
            </button>
            <button onClick={apply} className="flex-1 rounded-xl bg-fern py-3 text-[13.5px] font-bold text-emerald-50 shadow-[0_3px_12px_rgba(23,138,91,0.4)] transition hover:bg-emerald-700 active:scale-[0.98]">
              Apply to invoices
            </button>
          </div>
        ) : undefined
      }
    >
      {bill && preview && meta && (
        <>
          <div className="mb-4 flex items-center gap-3 rounded-xl border border-line bg-white/70 p-3.5">
            <span className={`flex h-11 w-11 items-center justify-center rounded-xl border ${meta.tone}`}>
              <Icon size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="tnum font-display text-[22px] font-bold leading-none">{fmtRs(bill.total)}</p>
              <p className="mt-1 text-[11.5px] text-slate-500">{bill.note || 'Master bill total'}</p>
            </div>
            {bill.applied ? (
              <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                <ClipboardCheck size={13} /> Applied {bill.appliedOn ? fmtDate(bill.appliedOn) : ''}
              </span>
            ) : (
              <Pill tone="amber" dot>draft</Pill>
            )}
          </div>

          {!bill.applied && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Total bill (Rs)">
                  <input
                    className="inp tnum"
                    type="number"
                    inputMode="numeric"
                    value={bill.total || ''}
                    onChange={(e) => set({ total: Math.max(0, parseInt(e.target.value || '0', 10)) })}
                  />
                </Field>
                <Field label="Common / landlord portion (Rs)">
                  <input
                    className="inp tnum"
                    type="number"
                    inputMode="numeric"
                    value={bill.commonDeduct || ''}
                    onChange={(e) => set({ commonDeduct: Math.max(0, parseInt(e.target.value || '0', 10)) })}
                  />
                </Field>
              </div>
              <Field label="Allocation method">
                <Seg
                  gid={`bill-method-${bill.id}`}
                  value={bill.method}
                  onChange={(m: SplitMethod) => set({ method: m })}
                  options={[
                    { value: 'meter', label: <span className="flex items-center gap-1"><Gauge size={13} /> Meter</span> },
                    { value: 'percent', label: <span className="flex items-center gap-1"><Percent size={13} /> %</span> },
                    { value: 'heads', label: <span className="flex items-center gap-1"><Users size={13} /> Heads</span> },
                    { value: 'even', label: <span className="flex items-center gap-1"><Equal size={13} /> Even</span> },
                  ]}
                />
              </Field>
              <p className="-mt-1 mb-3 text-[11.5px] text-slate-400">
                {bill.method === 'meter' && "Enter this cycle's sub-meter readings per unit — shares follow usage."}
                {bill.method === 'percent' && 'Fixed percentage per unit — should total 100%.'}
                {bill.method === 'heads' && 'Shares follow registered occupant headcounts.'}
                {bill.method === 'even' && 'Allocable amount split evenly across occupied units.'}
              </p>
            </>
          )}

          {bill.method === 'meter' && !bill.applied && (
            <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {occupied.map((u) => (
                <div key={u.id} className="rounded-lg border border-line bg-white/60 p-2">
                  <p className="truncate text-[11px] font-bold text-slate-500">
                    {u.name} <span className="text-slate-300">· {u.meterNo}</span>
                  </p>
                  <input
                    className="inp tnum mt-1 !py-1.5 text-[13.5px]"
                    type="number"
                    inputMode="numeric"
                    value={bill.readings[u.id] ?? 0}
                    onChange={(e) => set({ readings: { ...bill.readings, [u.id]: Math.max(0, parseInt(e.target.value || '0', 10)) } })}
                  />
                </div>
              ))}
            </div>
          )}

          {bill.method === 'percent' && !bill.applied && (
            <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {occupied.map((u) => (
                <div key={u.id} className="rounded-lg border border-line bg-white/60 p-2">
                  <p className="truncate text-[11px] font-bold text-slate-500">{u.name}</p>
                  <div className="mt-1 flex items-center gap-1">
                    <input
                      className="inp tnum !py-1.5 text-[13.5px]"
                      type="number"
                      inputMode="numeric"
                      value={bill.percents[u.id] ?? 0}
                      onChange={(e) => set({ percents: { ...bill.percents, [u.id]: Math.max(0, parseInt(e.target.value || '0', 10)) } })}
                    />
                    <span className="text-[12px] font-bold text-slate-400">%</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="rounded-xl border border-line bg-mist/50 p-3.5">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">Live allocation</p>
              <span className="tnum text-[11.5px] font-bold text-slate-500">
                {fmtRs(preview.allocable)} ÷ {occupied.length} units
              </span>
            </div>
            <div className="space-y-1.5">
              {occupied.map((u) => {
                const t = state.tenants.find((x) => x.id === u.tenantId);
                return (
                  <div key={u.id} className="flex items-center justify-between rounded-lg bg-paper px-2.5 py-1.5">
                    <span className="min-w-0 truncate text-[12.5px] font-semibold">
                      {u.name} <span className="font-normal text-slate-400">· {t?.name}</span>
                    </span>
                    <span className="tnum font-display text-[13px] font-bold text-pine">{fmtRs(preview.shares[u.id] ?? 0)}</span>
                  </div>
                );
              })}
            </div>
            <p className="mt-2 text-[11px] text-slate-400">
              {fmtRs(bill.commonDeduct)} stays with the landlord (common areas) · rounding balanced automatically
            </p>
          </div>
        </>
      )}
    </Sheet>
  );
}

function AddBillSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, dispatch, toast } = useApp();
  const [kind, setKind] = useState<BillKind>('electricity');
  const [total, setTotal] = useState('');
  const [common, setCommon] = useState('0');
  const [method, setMethod] = useState<SplitMethod>('meter');

  const submit = () => {
    const t = parseInt(total || '0', 10);
    if (!t) {
      toast('Enter the master bill total', 'warn');
      return;
    }
    const occupied = state.units.filter((u) => u.tenantId);
    const evenPct = Math.floor(100 / Math.max(1, occupied.length));
    const percents: Record<string, number> = {};
    occupied.forEach((u) => (percents[u.id] = evenPct));
    const bill: UtilityBill = {
      id: uid(),
      kind,
      cycle: state.currentCycle,
      total: t,
      commonDeduct: Math.max(0, parseInt(common || '0', 10)),
      method,
      readings: {},
      percents,
      applied: false,
      note: `Added ${fmtDate(TODAY)}`,
    };
    dispatch({ type: 'ADD_BILL', bill });
    toast('Master bill added — set the split, then apply');
    setTotal('');
    setCommon('0');
    onClose();
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Add master bill"
      subtitle={`Billed into ${monthLabel(state.currentCycle)}`}
      footer={
        <button onClick={submit} className="w-full rounded-xl bg-fern py-3 text-[14px] font-bold text-emerald-50 shadow-[0_3px_12px_rgba(23,138,91,0.4)] transition hover:bg-emerald-700 active:scale-[0.98]">
          Add & open splitter
        </button>
      }
    >
      <Field label="Utility type">
        <select className="inp" value={kind} onChange={(e) => setKind(e.target.value as BillKind)}>
          <option value="electricity">Electricity (CEB master meter)</option>
          <option value="water">Water (NWSDB)</option>
          <option value="waste">Trash / Waste contract</option>
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Total (Rs)">
          <input className="inp tnum" type="number" inputMode="numeric" value={total} onChange={(e) => setTotal(e.target.value)} placeholder="0" />
        </Field>
        <Field label="Common portion (Rs)">
          <input className="inp tnum" type="number" inputMode="numeric" value={common} onChange={(e) => setCommon(e.target.value)} />
        </Field>
      </div>
      <Field label="Default split method">
        <Seg
          gid="add-bill-method"
          value={method}
          onChange={setMethod}
          options={[
            { value: 'meter', label: <span className="flex items-center gap-1"><Gauge size={13} /> Meter</span> },
            { value: 'percent', label: <span className="flex items-center gap-1"><Percent size={13} /> %</span> },
            { value: 'heads', label: <span className="flex items-center gap-1"><Users size={13} /> Heads</span> },
            { value: 'even', label: <span className="flex items-center gap-1"><Equal size={13} /> Even</span> },
          ]}
        />
      </Field>
      <p className="text-[11.5px] leading-relaxed text-slate-400">
        After adding, open the bill to enter sub-meter readings or percentages, then apply — shares are appended to each tenant's rent invoice automatically.
      </p>
    </Sheet>
  );
}
