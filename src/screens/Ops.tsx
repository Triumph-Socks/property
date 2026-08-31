import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Camera, Check, Gavel, Hammer, Landmark, Lightbulb, Plus, Trash2, Wrench } from 'lucide-react';
import { useApp } from '../lib/store';
import { TODAY, fmtDate, fmtRs, uid } from '../lib/engine';
import type { RepairTicket } from '../lib/types';
import { EmptyState, Field, PhotoViewer, Pill, SectionHead, Seg, Sheet } from '../components/ui';

type View = 'repairs' | 'taxes' | 'legal';

const STAGES = ['Reminder', 'Formal warning', 'Default notice', 'Court / eviction'];

export default function Ops() {
  const { state, dispatch, toast, focusUnit, setFocusUnit } = useApp();
  const [view, setView] = useState<View>('repairs');
  const [ticketOpen, setTicketOpen] = useState(false);
  const [taxOpen, setTaxOpen] = useState(false);
  const [legalOpen, setLegalOpen] = useState<string | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);

  useEffect(() => {
    if (focusUnit === 'taxes' || focusUnit === 'legal' || focusUnit === 'repairs') {
      setView(focusUnit as View);
      setFocusUnit(null);
    }
  }, [focusUnit, setFocusUnit]);

  const cycle = state.currentCycle;
  const openCount = state.tickets.filter((t) => t.status === 'open').length;
  const progressCount = state.tickets.filter((t) => t.status === 'progress').length;
  const landlordSpend = state.tickets
    .filter((t) => t.responsibility === 'landlord' && t.status === 'done' && t.date.startsWith(cycle))
    .reduce((a, t) => a + t.cost, 0);
  const unitName = (id: string) => (id === 'COMMON' ? 'Compound common' : state.units.find((u) => u.id === id)?.name ?? id);

  const taxesPaid = state.taxes.filter((t) => t.status === 'paid').reduce((a, t) => a + t.amount, 0);
  const taxesDue = state.taxes.filter((t) => t.status !== 'paid').reduce((a, t) => a + t.amount, 0);

  const nextStatus = (s: RepairTicket['status']) => (s === 'open' ? 'progress' : 'done');

  return (
    <div>
      <div className="mb-4">
        <h1 className="font-display text-[22px] font-bold tracking-tight">Repairs, taxes & legal</h1>
        <p className="text-[13px] text-slate-500">Everything that costs money beyond the utility meter</p>
      </div>

      <div className="mb-4 sm:max-w-md">
        <Seg
          gid="ops-view"
          value={view}
          onChange={setView}
          options={[
            { value: 'repairs', label: <span className="flex items-center gap-1.5"><Wrench size={14} /> Repairs</span> },
            { value: 'taxes', label: <span className="flex items-center gap-1.5"><Landmark size={14} /> Taxes</span> },
            { value: 'legal', label: <span className="flex items-center gap-1.5"><Gavel size={14} /> Legal</span> },
          ]}
        />
      </div>

      {view === 'repairs' && (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Pill tone="amber" dot>{openCount} open</Pill>
            <Pill tone="sky" dot>{progressCount} in progress</Pill>
            <Pill tone="pine">landlord spend · {fmtRs(landlordSpend)} this month</Pill>
            <button
              onClick={() => setTicketOpen(true)}
              className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-pine px-3.5 py-2 text-[12.5px] font-bold text-emerald-50 shadow transition hover:bg-pine-deep active:scale-95"
            >
              <Plus size={14} /> New ticket
            </button>
          </div>
          <div className="space-y-2.5">
            {state.tickets.map((t, i) => (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                className={`card overflow-hidden border-l-[3.5px] ${t.status === 'open' ? 'border-l-amber-400' : t.status === 'progress' ? 'border-l-sky-500' : 'border-l-emerald-500'}`}
              >
                <div className="flex items-start gap-3 p-3.5">
                  {t.photo && (
                    <button onClick={() => setPhoto(t.photo ?? null)} className="h-14 w-16 shrink-0 overflow-hidden rounded-lg border border-line">
                      <img src={t.photo} alt="" className="h-full w-full object-cover transition hover:scale-105" />
                    </button>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-bold leading-tight">{t.title}</p>
                    <p className="mt-0.5 text-[11.5px] text-slate-500">
                      {unitName(t.unitId)} · {fmtDate(t.date)}
                      {t.vendor && t.vendor !== '—' ? ` · ${t.vendor}` : ''}
                    </p>
                    <p className="mt-1 line-clamp-2 text-[12.5px] text-slate-600">{t.detail}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <Pill tone={t.responsibility === 'landlord' ? 'pine' : 'amber'}>
                        {t.responsibility === 'landlord' ? 'Landlord cost' : 'Tenant damage'}
                      </Pill>
                      <Pill tone={t.status === 'open' ? 'amber' : t.status === 'progress' ? 'sky' : 'emerald'} dot>
                        {t.status === 'progress' ? 'In progress' : t.status}
                      </Pill>
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <span className="tnum font-display text-[16px] font-bold">{fmtRs(t.cost)}</span>
                    {t.status !== 'done' ? (
                      <button
                        onClick={() => {
                          dispatch({ type: 'TICKET_STATUS', id: t.id, status: nextStatus(t.status) });
                          toast(t.status === 'open' ? 'Marked in progress' : 'Repair completed');
                        }}
                        className="rounded-lg border border-fern/40 bg-mint px-2.5 py-1.5 text-[11.5px] font-bold text-pine transition hover:bg-emerald-100 active:scale-95"
                      >
                        {t.status === 'open' ? 'Start' : 'Mark done'}
                      </button>
                    ) : (
                      <span className="flex items-center gap-1 text-[11.5px] font-bold text-emerald-600">
                        <Check size={13} /> done
                      </span>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
            {state.tickets.length === 0 && <EmptyState icon={<Hammer size={20} />} title="No tickets" hint="Log maintenance as soon as a tenant reports it." />}
          </div>
        </>
      )}

      {view === 'taxes' && (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Pill tone="emerald" dot>paid 2026 · {fmtRs(taxesPaid)}</Pill>
            <Pill tone="amber" dot>upcoming · {fmtRs(taxesDue)}</Pill>
            <button
              onClick={() => setTaxOpen(true)}
              className="ml-auto inline-flex items-center gap-1.5 rounded-lg bg-pine px-3.5 py-2 text-[12.5px] font-bold text-emerald-50 shadow transition hover:bg-pine-deep active:scale-95"
            >
              <Plus size={14} /> Add entry
            </button>
          </div>
          <SectionHead title="Municipal rates, levies & waste fees" hint="Local government charges against the property" />
          <div className="space-y-2">
            {[...state.taxes]
              .sort((a, b) => (a.due < b.due ? -1 : 1))
              .map((t, i) => {
                const Icon = t.kind.toLowerCase().includes('waste') ? Trash2 : t.kind.toLowerCase().includes('levy') ? Lightbulb : Landmark;
                return (
                  <motion.div
                    key={t.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}
                    className="card flex items-center gap-3 p-3"
                  >
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${t.kind.toLowerCase().includes('waste') ? 'bg-slate-100 text-slate-500 border-slate-300' : 'bg-mint text-fern border-emerald-900/10'}`}>
                      <Icon size={16} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-bold">{t.period}</p>
                      <p className="text-[11.5px] text-slate-500">
                        {t.kind} · due {fmtDate(t.due)}
                        {t.paidOn ? ` · paid ${fmtDate(t.paidOn)}` : ''}
                      </p>
                    </div>
                    <span className="tnum font-display text-[15px] font-bold">{fmtRs(t.amount)}</span>
                    {t.status === 'paid' ? (
                      <Pill tone="emerald" dot>Paid</Pill>
                    ) : (
                      <button
                        onClick={() => {
                          dispatch({ type: 'PAY_TAX', id: t.id });
                          toast('Marked paid — reflected in net revenue');
                        }}
                        className="rounded-lg border border-fern/40 bg-mint px-2.5 py-1.5 text-[11.5px] font-bold text-pine transition hover:bg-emerald-100 active:scale-95"
                      >
                        Mark paid
                      </button>
                    )}
                  </motion.div>
                );
              })}
          </div>
        </>
      )}

      {view === 'legal' && (
        <div className="space-y-4">
          {state.legal.map((c) => {
            const t = state.tenants.find((x) => x.id === c.tenantId);
            const fees = c.entries.reduce((a, e) => a + e.fee, 0);
            return (
              <motion.div key={c.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card overflow-hidden">
                <div className="border-b border-line bg-pine-deep px-4 py-3.5 text-emerald-50">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-emerald-300">Legal action · {unitName(c.unitId)}</p>
                      <p className="font-display text-[16px] font-bold leading-tight">{c.subject}</p>
                      <p className="text-[12px] text-emerald-200/80">{t?.name} · NIC {t?.nic}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-300/70">Legal fees</p>
                      <p className="tnum font-display text-[18px] font-bold">{fmtRs(fees)}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center">
                    {STAGES.map((s, i) => (
                      <div key={s} className="flex flex-1 items-center last:flex-none">
                        <div className="flex flex-col items-center">
                          <span
                            className={`flex h-6 w-6 items-center justify-center rounded-full border-2 text-[10px] font-bold ${
                              i < c.stage
                                ? 'border-emerald-400 bg-emerald-400 text-pine-deep'
                                : i === c.stage
                                  ? 'border-amber-400 bg-amber-400/20 text-amber-300'
                                  : 'border-emerald-400/25 text-emerald-400/40'
                            }`}
                          >
                            {i < c.stage ? <Check size={12} /> : i + 1}
                          </span>
                          <span className={`mt-1 hidden text-[9.5px] font-bold uppercase tracking-wide sm:block ${i <= c.stage ? 'text-emerald-200' : 'text-emerald-400/40'}`}>{s}</span>
                        </div>
                        {i < STAGES.length - 1 && <span className={`mx-1 mb-4 h-0.5 flex-1 rounded ${i < c.stage ? 'bg-emerald-400' : 'bg-emerald-400/20'}`} />}
                      </div>
                    ))}
                  </div>
                  <p className="mt-1 text-[10.5px] font-bold uppercase tracking-wide text-amber-300 sm:hidden">Now: {STAGES[c.stage]}</p>
                </div>
                <div className="p-4">
                  <div className="space-y-0.5">
                    {c.entries.map((e, i) => (
                      <div key={e.id} className="relative flex gap-3 pb-3 last:pb-0">
                        {i < c.entries.length - 1 && <span className="absolute left-[5px] top-4 h-full w-px bg-line" />}
                        <span className="mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full border-2 border-fern bg-mint" />
                        <div className="min-w-0 flex-1">
                          <p className="text-[13px] font-semibold leading-tight">{e.label}</p>
                          <p className="text-[11px] text-slate-400">{fmtDate(e.date)}{e.fee > 0 && <span className="tnum font-bold text-rose-600"> · fee {fmtRs(e.fee)}</span>}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={() => setLegalOpen(c.id)}
                    className="mt-3 w-full rounded-xl bg-pine py-2.5 text-[13px] font-bold text-emerald-50 transition hover:bg-pine-deep active:scale-[0.98]"
                  >
                    {c.stage < 3 ? `Log next step → ${STAGES[c.stage + 1]}` : 'Log court update'}
                  </button>
                </div>
              </motion.div>
            );
          })}
          {state.legal.length === 0 && <EmptyState icon={<Gavel size={20} />} title="No legal actions" hint="A clean book — notices and court steps will appear here." />}
        </div>
      )}

      <NewTicketSheet open={ticketOpen} onClose={() => setTicketOpen(false)} />
      <NewTaxSheet open={taxOpen} onClose={() => setTaxOpen(false)} />
      <LegalStepSheet caseId={legalOpen} onClose={() => setLegalOpen(null)} />

      <AnimatePresence>{photo && <PhotoViewer photos={[photo]} index={0} onIndex={() => undefined} onClose={() => setPhoto(null)} />}</AnimatePresence>
    </div>
  );
}

function NewTicketSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { state, dispatch, toast } = useApp();
  const [unitId, setUnitId] = useState('H1');
  const [title, setTitle] = useState('');
  const [detail, setDetail] = useState('');
  const [cost, setCost] = useState('');
  const [resp, setResp] = useState<'landlord' | 'tenant'>('landlord');
  const [photo, setPhoto] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const onFile = (f: File | undefined) => {
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => setPhoto(String(reader.result));
    reader.readAsDataURL(f);
  };

  const submit = () => {
    const c = parseInt(cost || '0', 10);
    if (!title.trim() || !c) {
      toast('Add a title and an estimated cost', 'warn');
      return;
    }
    dispatch({
      type: 'ADD_TICKET',
      ticket: { id: uid(), unitId, title: title.trim(), detail: detail.trim() || '—', cost: c, responsibility: resp, status: 'open', date: TODAY, vendor: '—', photo },
    });
    toast('Repair ticket opened');
    setTitle(''); setDetail(''); setCost(''); setPhoto(null);
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title="New repair ticket" subtitle="Assign cost & responsibility up front"
      footer={
        <button onClick={submit} className="w-full rounded-xl bg-fern py-3 text-[14px] font-bold text-emerald-50 shadow-[0_3px_12px_rgba(23,138,91,0.4)] transition hover:bg-emerald-700 active:scale-[0.98]">
          Open ticket
        </button>
      }
    >
      <Field label="Unit">
        <select className="inp" value={unitId} onChange={(e) => setUnitId(e.target.value)}>
          {state.units.map((u) => (
            <option key={u.id} value={u.id}>{u.name}</option>
          ))}
          <option value="COMMON">Compound common</option>
        </select>
      </Field>
      <Field label="What broke?">
        <input className="inp" placeholder="e.g. Ceiling fan capacitor" value={title} onChange={(e) => setTitle(e.target.value)} />
      </Field>
      <Field label="Details">
        <textarea className="inp min-h-[70px]" placeholder="Symptoms, access notes…" value={detail} onChange={(e) => setDetail(e.target.value)} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Est. cost (Rs)">
          <input className="inp tnum" type="number" inputMode="numeric" value={cost} onChange={(e) => setCost(e.target.value)} />
        </Field>
        <Field label="Responsibility">
          <Seg
            gid="ticket-resp"
            value={resp}
            onChange={setResp}
            options={[
              { value: 'landlord', label: 'Landlord' },
              { value: 'tenant', label: 'Tenant' },
            ]}
          />
        </Field>
      </div>
      <Field label="Repair photo (optional)">
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
        {photo ? (
          <div className="relative inline-block">
            <img src={photo} alt="upload preview" className="h-24 w-36 rounded-xl border border-line object-cover" />
            <button onClick={() => setPhoto(null)} className="absolute -right-2 -top-2 rounded-full bg-rose-600 p-1 text-rose-50 shadow" aria-label="Remove photo">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
            </button>
          </div>
        ) : (
          <button onClick={() => fileRef.current?.click()} className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-mist/60 py-4 text-[12.5px] font-bold text-slate-500 transition hover:border-fern/50 hover:text-pine">
            <Camera size={16} /> Tap to attach a photo
          </button>
        )}
      </Field>
    </Sheet>
  );
}

function NewTaxSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { dispatch, toast } = useApp();
  const [kind, setKind] = useState('Property rates');
  const [period, setPeriod] = useState('');
  const [amount, setAmount] = useState('');
  const [due, setDue] = useState('2026-04-20');

  const submit = () => {
    const a = parseInt(amount || '0', 10);
    if (!period.trim() || !a) {
      toast('Add a period and amount', 'warn');
      return;
    }
    dispatch({ type: 'ADD_TAX', entry: { id: uid(), period: period.trim(), kind, amount: a, due, status: due <= TODAY ? 'due' : 'upcoming' } });
    toast('Tax / fee entry added');
    setPeriod(''); setAmount('');
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title="Add tax / waste entry" subtitle="Municipal rates, levies, waste contracts"
      footer={
        <button onClick={submit} className="w-full rounded-xl bg-fern py-3 text-[14px] font-bold text-emerald-50 shadow transition hover:bg-emerald-700 active:scale-[0.98]">
          Save entry
        </button>
      }
    >
      <Field label="Type">
        <select className="inp" value={kind} onChange={(e) => setKind(e.target.value)}>
          {['Property rates', 'Waste management', 'Levy', 'Other'].map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </Field>
      <Field label="Period">
        <input className="inp" placeholder="e.g. Municipal rates — Q3 2026" value={period} onChange={(e) => setPeriod(e.target.value)} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Amount (Rs)">
          <input className="inp tnum" type="number" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        <Field label="Due date">
          <input className="inp tnum" type="date" value={due} onChange={(e) => setDue(e.target.value)} />
        </Field>
      </div>
    </Sheet>
  );
}

function LegalStepSheet({ caseId, onClose }: { caseId: string | null; onClose: () => void }) {
  const { state, dispatch, toast } = useApp();
  const [label, setLabel] = useState('');
  const [fee, setFee] = useState('0');
  const [advance, setAdvance] = useState(true);
  const c = state.legal.find((x) => x.id === caseId);

  const submit = () => {
    if (!c || !label.trim()) {
      toast('Describe the step taken', 'warn');
      return;
    }
    dispatch({ type: 'ADD_LEGAL', caseId: c.id, label: label.trim(), fee: Math.max(0, parseInt(fee || '0', 10) || 0), advance: advance && c.stage < 3 });
    toast(advance && c.stage < 3 ? `Advanced to: ${STAGES[Math.min(3, c.stage + 1)]}` : 'Step logged');
    setLabel(''); setFee('0'); setAdvance(true);
    onClose();
  };

  return (
    <Sheet open={!!caseId} onClose={onClose} title="Log legal step" subtitle={c?.subject}
      footer={
        <button onClick={submit} className="w-full rounded-xl bg-fern py-3 text-[14px] font-bold text-emerald-50 shadow transition hover:bg-emerald-700 active:scale-[0.98]">
          Record step
        </button>
      }
    >
      <Field label="Step taken">
        <input className="inp" placeholder={c && c.stage < 3 ? `e.g. ${STAGES[c.stage + 1]} filed…` : 'e.g. Hearing scheduled…'} value={label} onChange={(e) => setLabel(e.target.value)} />
      </Field>
      <Field label="Legal fee (Rs)">
        <input className="inp tnum" type="number" inputMode="numeric" value={fee} onChange={(e) => setFee(e.target.value)} />
      </Field>
      {c && c.stage < 3 && (
        <button onClick={() => setAdvance(!advance)} className="flex w-full items-center gap-2.5 rounded-xl border border-line bg-mist/60 px-3 py-2.5 text-left transition hover:border-fern/40">
          <span className={`flex h-5 w-5 items-center justify-center rounded-md border-2 transition ${advance ? 'border-fern bg-fern text-emerald-50' : 'border-slate-300 bg-white'}`}>
            {advance && <Check size={12} />}
          </span>
          <span className="text-[12.5px] font-semibold text-slate-600">
            Advance stage to <b className="text-pine">{STAGES[c.stage + 1]}</b>
          </span>
        </button>
      )}
    </Sheet>
  );
}
