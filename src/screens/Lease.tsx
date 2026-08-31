import { useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { FileText, Plus, Printer, Trash2 } from 'lucide-react';
import { useApp } from '../lib/store';
import { TODAY, buildLease, fmtDateFull, fmtRs, leaseSummaryText, uid, waLink } from '../lib/engine';
import { Field, Seg, WaIcon } from '../components/ui';

export default function Lease() {
  const { state, dispatch, toast } = useApp();
  const occupied = state.units.filter((u) => u.tenantId);
  const [tenantId, setTenantId] = useState(occupied[0]?.tenantId ?? '');
  const [term, setTerm] = useState<'6' | '12' | '24'>('12');
  const [start, setStart] = useState(TODAY);
  const [clauseTab, setClauseTab] = useState<'library' | 'custom'>('library');
  const [cTitle, setCTitle] = useState('');
  const [cBody, setCBody] = useState('');

  const lease = buildLease(state, tenantId, { term: parseInt(term, 10), start });

  const addClause = () => {
    if (!cTitle.trim() || !cBody.trim()) {
      toast('Add both a title and clause text', 'warn');
      return;
    }
    dispatch({ type: 'ADD_CLAUSE', clause: { id: uid(), title: cTitle.trim(), body: cBody.trim(), custom: true } });
    toast('Clause added & attached');
    setCTitle('');
    setCBody('');
  };

  return (
    <div>
      <div className="mb-4">
        <h1 className="font-display text-[22px] font-bold tracking-tight">Lease agreement builder</h1>
        <p className="text-[13px] text-slate-500">Modular template · filled from the register · print or WhatsApp</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        {/* ---------- controls ---------- */}
        <div className="space-y-4">
          <div className="card p-4">
            <Field label="Tenant & unit">
              <select className="inp" value={tenantId} onChange={(e) => setTenantId(e.target.value)}>
                {occupied.map((u) => {
                  const t = state.tenants.find((x) => x.id === u.tenantId);
                  return (
                    <option key={u.id} value={u.tenantId ?? ''}>
                      {t?.name} — {u.name}
                    </option>
                  );
                })}
              </select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Term">
                <Seg
                  gid="lease-term"
                  value={term}
                  onChange={setTerm}
                  options={[
                    { value: '6', label: '6 mo' },
                    { value: '12', label: '12 mo' },
                    { value: '24', label: '24 mo' },
                  ]}
                />
              </Field>
              <Field label="Starts">
                <input className="inp tnum" type="date" value={start} onChange={(e) => setStart(e.target.value)} />
              </Field>
            </div>
            {lease && (
              <div className="grid grid-cols-3 gap-2 rounded-xl border border-line bg-mist/60 p-2.5 text-center">
                <div>
                  <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">Rent</p>
                  <p className="tnum font-display text-[13px] font-bold">{fmtRs(lease.unit.rent)}</p>
                </div>
                <div>
                  <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">Key money</p>
                  <p className="tnum font-display text-[13px] font-bold">{fmtRs(lease.deposit)}</p>
                </div>
                <div>
                  <p className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400">Ends</p>
                  <p className="tnum font-display text-[13px] font-bold">{lease.end.slice(0, 7)}</p>
                </div>
              </div>
            )}
          </div>

          <div className="card p-4">
            <div className="mb-3">
              <Seg
                gid="clause-tab"
                value={clauseTab}
                onChange={setClauseTab}
                options={[
                  { value: 'library', label: 'Clause library' },
                  { value: 'custom', label: 'Custom clause' },
                ]}
              />
            </div>

            {clauseTab === 'library' && (
              <div className="space-y-2">
                {state.clauses.map((c) => {
                  const active = state.activeClauseIds.includes(c.id);
                  return (
                    <div key={c.id} className="flex items-stretch gap-1.5">
                      <button
                        onClick={() => dispatch({ type: 'TOGGLE_CLAUSE', id: c.id })}
                        className={`flex-1 rounded-l-full border py-2 pl-3.5 text-left text-[12.5px] font-bold transition active:scale-[0.99] ${
                          c.custom ? 'rounded-r-none pr-2' : 'rounded-r-full pr-3.5'
                        } ${active ? 'border-pine bg-pine text-emerald-50' : 'border-line bg-white/60 text-slate-500 hover:border-fern/40'}`}
                      >
                        <span className="mr-1.5">{active ? '✓' : '+'}</span>
                        {c.title}
                        {c.custom && <span className="ml-1.5 text-[9.5px] uppercase tracking-wider opacity-60">custom</span>}
                      </button>
                      {c.custom && (
                        <button
                          onClick={() => dispatch({ type: 'DELETE_CLAUSE', id: c.id })}
                          className="flex w-9 items-center justify-center rounded-r-full border border-line bg-white/60 text-slate-400 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600"
                          aria-label={`Delete ${c.title}`}
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  );
                })}
                <p className="text-[11px] text-slate-400">Tap a clause to attach it to the agreement preview.</p>
              </div>
            )}

            {clauseTab === 'custom' && (
              <div>
                <Field label="Clause title">
                  <input className="inp" placeholder="e.g. Parking Rule" value={cTitle} onChange={(e) => setCTitle(e.target.value)} />
                </Field>
                <Field label="Clause text">
                  <textarea
                    className="inp min-h-[90px]"
                    placeholder="One gate parking slot per unit, no blocking the well path…"
                    value={cBody}
                    onChange={(e) => setCBody(e.target.value)}
                  />
                </Field>
                <button onClick={addClause} className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-pine py-2.5 text-[13px] font-bold text-emerald-50 transition hover:bg-pine-deep active:scale-[0.98]">
                  <Plus size={14} /> Add clause
                </button>
              </div>
            )}
          </div>

          {lease && (
            <div className="flex gap-2">
              <button
                onClick={() => {
                  window.print();
                  toast('Print dialog opened — save as PDF');
                }}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-pine py-3 text-[13px] font-bold text-emerald-50 shadow transition hover:bg-pine-deep active:scale-[0.98]"
              >
                <Printer size={15} /> Print / PDF
              </button>
              <a
                href={waLink(leaseSummaryText(state, lease))}
                target="_blank"
                rel="noreferrer"
                className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-emerald-600/25 bg-mint py-3 text-[13px] font-bold text-pine transition hover:bg-emerald-100 active:scale-[0.98]"
              >
                <WaIcon size={15} /> WhatsApp summary
              </a>
            </div>
          )}
        </div>

        {/* ---------- preview ---------- */}
        <div className="card relative overflow-hidden p-5 sm:p-7">
          <span className="pointer-events-none absolute right-4 top-4 hidden items-center gap-1.5 rounded-full border border-line bg-mist px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400 sm:flex">
            <FileText size={11} /> Live preview
          </span>
          <AnimatePresence mode="wait">
            {lease ? (
              <motion.article
                key={tenantId + term + start + state.activeClauseIds.join(',')}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22 }}
                className="font-serif"
              >
                <header className="mb-5 border-b-2 border-ink pb-4 text-center">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-slate-500">Tenancy Agreement</p>
                  <h2 className="mt-1 text-[22px] font-semibold tracking-tight">{state.compound.name}</h2>
                  <p className="text-[12px] italic text-slate-500">{state.compound.place}</p>
                </header>
                {lease.sections.map((s, i) => (
                  <section key={s.title} className="mb-4">
                    <h3 className="mb-1 text-[12px] font-semibold uppercase tracking-[0.14em] text-pine">
                      {i + 1}. {s.title}
                    </h3>
                    <p className="text-justify text-[13.5px] leading-relaxed text-ink/90">{s.body}</p>
                  </section>
                ))}
                <div className="mt-8 grid grid-cols-2 gap-8">
                  <div>
                    <div className="h-14 border-b border-ink" />
                    <p className="mt-1 text-[11.5px] text-slate-500">Landlord — {state.compound.landlord}</p>
                  </div>
                  <div>
                    <div className="h-14 border-b border-ink" />
                    <p className="mt-1 text-[11.5px] text-slate-500">Tenant — {lease.tenant.name}</p>
                  </div>
                </div>
                <p className="mt-6 text-center text-[10.5px] italic text-slate-400">
                  Drafted {fmtDateFull(TODAY)} with EstatePulse · NIC {lease.tenant.nic}
                </p>
              </motion.article>
            ) : (
              <div className="flex min-h-[300px] flex-col items-center justify-center gap-2 text-center">
                <FileText size={28} className="text-slate-300" />
                <p className="text-sm font-semibold text-slate-500">No occupied unit selected</p>
                <p className="max-w-[260px] text-[12.5px] text-slate-400">Assign a tenant to a unit in the registry to generate an agreement.</p>
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* print-only copy — portaled outside .app-root so @media print can isolate it */}
      {createPortal(
        <div id="print-root">
          {lease && (
            <LeasePaperContent
              lease={lease}
              compound={state.compound.name + ', ' + state.compound.place}
              landlord={state.compound.landlord}
            />
          )}
        </div>,
        document.body,
      )}
    </div>
  );
}

function LeasePaperContent({
  lease,
  compound,
  landlord,
}: {
  lease: NonNullable<ReturnType<typeof buildLease>>;
  compound: string;
  landlord: string;
}) {
  return (
    <article style={{ fontFamily: 'Fraunces, Georgia, serif', color: '#111' }}>
      <header style={{ textAlign: 'center', borderBottom: '2px solid #111', paddingBottom: 14, marginBottom: 18 }}>
        <p style={{ fontSize: 11, letterSpacing: '0.3em', textTransform: 'uppercase', color: '#555' }}>Tenancy Agreement</p>
        <h1 style={{ fontSize: 22, margin: '4px 0 2px' }}>{compound}</h1>
      </header>
      {lease.sections.map((s, i) => (
        <section key={s.title} style={{ marginBottom: 14 }}>
          <h3 style={{ fontSize: 12, textTransform: 'uppercase', letterSpacing: '0.12em', margin: '0 0 4px' }}>
            {i + 1}. {s.title}
          </h3>
          <p style={{ fontSize: 13, lineHeight: 1.6, margin: 0, textAlign: 'justify' }}>{s.body}</p>
        </section>
      ))}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 32, marginTop: 36 }}>
        <div>
          <div style={{ height: 48, borderBottom: '1px solid #111' }} />
          <p style={{ fontSize: 11, color: '#444', marginTop: 4 }}>Landlord — {landlord}</p>
        </div>
        <div>
          <div style={{ height: 48, borderBottom: '1px solid #111' }} />
          <p style={{ fontSize: 11, color: '#444', marginTop: 4 }}>Tenant — {lease.tenant.name}</p>
        </div>
      </div>
    </article>
  );
}
