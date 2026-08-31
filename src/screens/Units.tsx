import { useEffect, useState } from 'react';
import type { ComponentType } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Building2,
  Camera,
  ChevronRight,
  ClipboardCheck,
  DoorOpen,
  Gauge,
  Home,
  KeyRound,
  Phone,
  Ruler,
  User,
  Users,
} from 'lucide-react';
import { useApp } from '../lib/store';
import { fmtDate, fmtDateFull, fmtRs, fmtRsShort, recordFor, rentStatus, tenantOfUnit } from '../lib/engine';
import type { Unit, UnitKind } from '../lib/types';
import { CompareSlider, EmptyState, PhotoViewer, Pill, SectionHead, StatusPill, WaIcon } from '../components/ui';
import DeductForm from '../components/DeductForm';

const KIND_ICON: Record<UnitKind, ComponentType<{ size?: number | string; className?: string }>> = {
  house: Home,
  studio: Building2,
  room: DoorOpen,
};

const GROUPS: { kind: UnitKind; title: string; desc: string }[] = [
  { kind: 'house', title: 'Main Houses', desc: 'Primary dwellings on the land' },
  { kind: 'studio', title: 'Detached Studios', desc: 'Self-contained garden units' },
  { kind: 'room', title: 'Partitioned Rooms', desc: 'Rooms across the letting wings' },
];

export default function Units() {
  const { state, focusUnit, setFocusUnit, setTab } = useApp();
  const [openId, setOpenId] = useState<string | null>(null);
  const [viewer, setViewer] = useState<{ photos: string[]; index: number } | null>(null);

  useEffect(() => {
    if (focusUnit && state.units.some((u) => u.id === focusUnit)) {
      setOpenId(focusUnit);
      setFocusUnit(null);
    }
  }, [focusUnit, state.units, setFocusUnit]);

  const openUnit = state.units.find((u) => u.id === openId) ?? null;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-display text-[22px] font-bold tracking-tight">Unit & asset registry</h1>
          <p className="text-[13px] text-slate-500">
            {state.units.length} units · {state.units.filter((u) => u.tenantId).length} let ·{' '}
            {Math.round((state.units.filter((u) => u.tenantId).length / state.units.length) * 100)}% occupancy
          </p>
        </div>
        <Pill tone="pine">hierarchy: house → studio → room</Pill>
      </div>

      {GROUPS.map((g) => {
        const units = state.units.filter((u) => u.kind === g.kind);
        if (!units.length) return null;
        const KIcon = KIND_ICON[g.kind];
        return (
          <section key={g.kind} className="mb-6">
            <SectionHead
              title={`${g.title} · ${units.length}`}
              hint={g.desc}
              right={<KIcon size={18} className="text-fern" />}
            />
            <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 no-scrollbar md:mx-0 md:grid md:grid-cols-3 md:overflow-visible md:px-0">
              {units.map((u, i) => {
                const t = tenantOfUnit(state, u);
                const d = state.deposits.find((x) => x.unitId === u.id);
                const vacant = !u.tenantId;
                return (
                  <motion.button
                    key={u.id}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05, duration: 0.3 }}
                    onClick={() => setOpenId(u.id)}
                    className="card group w-[240px] shrink-0 snap-start overflow-hidden text-left transition hover:border-fern/45 hover:shadow-[0_6px_20px_rgba(18,56,44,0.12)] active:scale-[0.985] md:w-auto"
                  >
                    <div className="relative h-32 overflow-hidden">
                      <img
                        src={u.photos[0]}
                        alt={u.name}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.05]"
                        loading="lazy"
                      />
                      <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-pine-deep/85 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-100">
                        <KIcon size={11} /> {u.kind}
                      </span>
                      <span className="tnum absolute right-2 top-2 rounded-full bg-paper/90 px-2 py-0.5 text-[10px] font-bold text-pine shadow-sm">
                        {u.meterNo}
                      </span>
                      {vacant && (
                        <span className="absolute bottom-2 left-2 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-950 shadow">
                          Vacant — ready to let
                        </span>
                      )}
                    </div>
                    <div className="p-3">
                      <p className="font-display text-[15px] font-bold tracking-tight">{u.name}</p>
                      <p className="truncate text-[11.5px] text-slate-500">{u.label}</p>
                      <div className="mt-1.5 flex items-center gap-1.5 text-[12px] text-slate-600">
                        <User size={12} className="text-fern" />
                        <span className="truncate font-semibold">{t ? t.name : 'No tenant'}</span>
                        {t && (
                          <span className="flex items-center gap-0.5 text-slate-400">
                            · <Users size={11} /> {t.heads}
                          </span>
                        )}
                      </div>
                      <div className="mt-2.5 flex items-center justify-between">
                        <span className="tnum font-display text-[15px] font-bold text-pine">
                          {fmtRsShort(u.rent)}
                          <span className="text-[10.5px] font-semibold text-slate-400"> /mo</span>
                        </span>
                        <span className="tnum flex items-center gap-1 rounded-full bg-mint px-2 py-0.5 text-[10.5px] font-bold text-pine">
                          <KeyRound size={11} /> {d ? fmtRsShort(d.collected) : '—'}
                        </span>
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </section>
        );
      })}

      <AnimatePresence>
        {openUnit && (
          <UnitSheet
            unit={openUnit}
            onClose={() => {
              setOpenId(null);
              setFocusUnit(null);
            }}
            onPhoto={(photos, i) => setViewer({ photos, index: i })}
            onOpenRent={() => {
              setFocusUnit(openUnit.id);
              setTab('rent');
              setOpenId(null);
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {viewer && (
          <PhotoViewer
            photos={viewer.photos}
            index={viewer.index}
            onIndex={(i) => setViewer({ ...viewer, index: i })}
            onClose={() => setViewer(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function UnitSheet({
  unit,
  onClose,
  onPhoto,
  onOpenRent,
}: {
  unit: Unit;
  onClose: () => void;
  onPhoto: (photos: string[], i: number) => void;
  onOpenRent: () => void;
}) {
  const { state } = useApp();
  const tenant = tenantOfUnit(state, unit);
  const deposit = state.deposits.find((d) => d.unitId === unit.id);
  const inspections = state.inspections.filter((i) => i.unitId === unit.id);
  const rec = recordFor(state, unit.id);
  const deductTotal = deposit ? deposit.deductions.reduce((a, d) => a + d.cost, 0) : 0;
  const held = deposit ? Math.max(0, deposit.collected - deductTotal - deposit.refunded) : 0;
  const KIcon = KIND_ICON[unit.kind];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <button aria-label="Close" onClick={onClose} className="absolute inset-0 bg-pine-deep/50 backdrop-blur-[2px]" />
      <motion.div
        initial={{ y: '100%', opacity: 0.6 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: '100%', opacity: 0.4 }}
        transition={{ type: 'spring', damping: 32, stiffness: 330 }}
        className="relative flex max-h-[94dvh] w-full flex-col overflow-hidden rounded-t-[1.4rem] border border-line bg-paper shadow-2xl sm:max-h-[88dvh] sm:max-w-2xl sm:rounded-[1.1rem]"
      >
        <div className="relative h-44 shrink-0">
          <img src={unit.photos[0]} alt={unit.name} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-pine-deep/85 via-pine-deep/20 to-transparent" />
          <button onClick={onClose} className="absolute right-3 top-3 rounded-full bg-ink/50 p-2 text-emerald-50 backdrop-blur transition hover:bg-ink/70 active:scale-90" aria-label="Close">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
          <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
            <div>
              <span className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.16em] text-emerald-300">
                <KIcon size={12} /> {unit.kind} · {unit.sqm} m² · {unit.meterNo}
              </span>
              <h3 className="font-display text-[22px] font-bold tracking-tight text-emerald-50">{unit.name}</h3>
            </div>
            {rec ? <StatusPill status={rentStatus(rec)} /> : <Pill tone="amber" dot>Vacant</Pill>}
          </div>
        </div>

        <div className="grow overflow-y-auto px-5 pb-8 pt-4">
          {/* gallery */}
          <p className="label flex items-center gap-1.5">
            <Camera size={12} /> Live gallery · {unit.photos.length} photos
          </p>
          <div className="mb-4 flex snap-x gap-2 overflow-x-auto pb-1 no-scrollbar">
            {unit.photos.map((p, i) => (
              <button key={i} onClick={() => onPhoto(unit.photos, i)} className="group relative h-24 w-36 shrink-0 snap-start overflow-hidden rounded-xl border border-line">
                <img src={p} alt="" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" loading="lazy" />
                <span className="absolute bottom-1 right-1 rounded-full bg-ink/60 px-1.5 py-0.5 text-[9px] font-bold text-emerald-100">{i + 1}</span>
              </button>
            ))}
          </div>

          {/* tenant / terms */}
          <div className="card mb-4 p-3.5">
            {tenant ? (
              <div className="flex flex-wrap items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-pine font-display text-[13px] font-bold text-emerald-200">
                  {tenant.name.split(' ').map((w) => w[0]).join('').slice(0, 2)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14.5px] font-bold">{tenant.name}</p>
                  <p className="text-[11.5px] text-slate-500">
                    {tenant.occupation} · NIC {tenant.nic} · {tenant.heads} occupant{tenant.heads > 1 ? 's' : ''} · since {fmtDate(tenant.since)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(`Hello ${tenant.name.split(' ')[0]}, regarding ${unit.name} at ${state.compound.name} —`)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 rounded-lg border border-emerald-600/25 bg-mint px-2.5 py-2 text-[12px] font-bold text-pine transition hover:bg-emerald-100 active:scale-95"
                  >
                    <WaIcon /> WhatsApp
                  </a>
                  <a
                    href={`tel:${tenant.phone.replace(/\s/g, '')}`}
                    className="flex items-center gap-1.5 rounded-lg border border-line bg-white/70 px-2.5 py-2 text-[12px] font-bold text-slate-600 transition hover:border-fern/40 active:scale-95"
                  >
                    <Phone size={13} /> Call
                  </a>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[14px] font-bold text-amber-700">Vacant — ready to let</p>
                  <p className="text-[12px] text-slate-500">Asking {fmtRs(unit.rent)}/mo · key money {fmtRs(unit.rent * 2)}</p>
                </div>
                <button onClick={onOpenRent} className="rounded-lg bg-pine px-3 py-2 text-[12px] font-bold text-emerald-100 transition hover:bg-pine-deep active:scale-95">
                  Open rent tracker
                </button>
              </div>
            )}
            <div className="mt-3 flex flex-wrap gap-1.5 border-t border-dashed border-line pt-3">
              <span className="flex items-center gap-1 rounded-full bg-mist px-2 py-1 text-[11px] font-semibold text-slate-600">
                <Ruler size={11} className="text-fern" /> {unit.sqm} m²
              </span>
              <span className="flex items-center gap-1 rounded-full bg-mist px-2 py-1 text-[11px] font-semibold text-slate-600">
                <Gauge size={11} className="text-fern" /> sub-meter {unit.meterNo}
              </span>
              <span className="tnum flex items-center gap-1 rounded-full bg-mist px-2 py-1 text-[11px] font-semibold text-slate-600">
                <KeyRound size={11} className="text-fern" /> rent {fmtRsShort(unit.rent)}
              </span>
              {unit.features.map((f) => (
                <span key={f} className="rounded-full bg-mist px-2 py-1 text-[11px] font-semibold text-slate-600">
                  {f}
                </span>
              ))}
            </div>
          </div>

          {/* deposit ledger */}
          <SectionHead
            title="Key money / security deposit"
            right={deposit ? <Pill tone={held > 0 ? 'pine' : 'slate'} dot>{held > 0 ? 'Held' : 'Settled'}</Pill> : <Pill tone="slate">No deposit</Pill>}
          />
          <div className="card mb-4 p-3.5">
            {deposit && (
              <>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-lg bg-mist/70 py-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Collected</p>
                    <p className="tnum font-display text-[14.5px] font-bold">{fmtRs(deposit.collected)}</p>
                  </div>
                  <div className="rounded-lg bg-mist/70 py-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Deducted</p>
                    <p className="tnum font-display text-[14.5px] font-bold text-rose-600">−{fmtRs(deductTotal)}</p>
                  </div>
                  <div className="rounded-lg bg-mint/70 py-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Held now</p>
                    <p className="tnum font-display text-[14.5px] font-bold text-pine">{fmtRs(held)}</p>
                  </div>
                </div>
                <p className="mt-2 text-[11px] text-slate-400">
                  Collected {fmtDateFull(deposit.collectedOn)}
                  {deposit.refunded > 0 ? ` · refunded ${fmtRs(deposit.refunded)} at vacancy` : ''}
                </p>
                {deposit.deductions.length > 0 && (
                  <div className="mt-2 space-y-1 border-t border-dashed border-line pt-2">
                    {deposit.deductions.map((d) => (
                      <div key={d.id} className="flex items-center justify-between text-[12.5px]">
                        <span className="text-slate-600">{d.item} <span className="text-[10.5px] text-slate-400">· {fmtDate(d.date)}</span></span>
                        <b className="tnum text-rose-600">−{fmtRs(d.cost)}</b>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
            {!deposit && (
              <p className="text-[12.5px] text-slate-500">No key money recorded for this unit yet. Log a deduction below to start the ledger.</p>
            )}
            <div className="mt-3">
              <DeductForm unitId={unit.id} />
            </div>
          </div>

          {/* inspections */}
          <SectionHead
            title="Inspection archive"
            hint="Before / after tenancy condition records"
            right={<ClipboardCheck size={17} className="text-fern" />}
          />
          {inspections.length === 0 && (
            <EmptyState icon={<ClipboardCheck size={20} />} title="No inspections yet" hint="Baseline photos are captured at move-in and compared at move-out." />
          )}
          <div className="space-y-4">
            {inspections.map((ins) => (
              <div key={ins.id} className="card overflow-hidden">
                <div className="border-b border-line bg-mist/50 px-3.5 py-2.5">
                  <p className="text-[13px] font-bold">{ins.title}</p>
                  <p className="text-[11px] text-slate-500">
                    Move-in {fmtDateFull(ins.moveInDate)}
                    {ins.moveOutDate ? ` → Move-out ${fmtDateFull(ins.moveOutDate)}` : ' · tenant in place'}
                  </p>
                </div>
                <div className="p-3.5">
                  {ins.outPhoto ? (
                    <CompareSlider a={ins.inPhoto} b={ins.outPhoto} />
                  ) : (
                    <button onClick={() => onPhoto([ins.inPhoto], 0)} className="block h-40 w-full overflow-hidden rounded-xl border border-line">
                      <img src={ins.inPhoto} alt="" className="h-full w-full object-cover transition hover:scale-[1.03]" />
                    </button>
                  )}
                  {ins.outPhoto && (
                    <p className="mt-1.5 text-center text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
                      drag to compare conditions
                    </p>
                  )}
                  <p className="mt-2.5 text-[12.5px] leading-relaxed text-slate-600">{ins.notes}</p>
                  {ins.damages.length > 0 && (
                    <div className="mt-2.5 space-y-1.5">
                      {ins.damages.map((d, i) => (
                        <div key={i} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-white/60 px-2.5 py-1.5">
                          <span className="text-[12.5px] font-semibold text-ink">{d.item}</span>
                          <span className="flex items-center gap-2">
                            <b className="tnum text-[12.5px]">{fmtRs(d.cost)}</b>
                            <Pill tone={d.deducted ? 'rose' : 'slate'}>{d.deducted ? 'Deposit deduction' : 'Landlord cost'}</Pill>
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  {ins.damages.length === 0 && (
                    <p className="mt-2 flex items-center gap-1.5 text-[12px] font-semibold text-emerald-700">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> No defects recorded — baseline clean
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>

          <button
            onClick={onOpenRent}
            className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-xl border border-line bg-white/70 py-3 text-[13px] font-bold text-pine transition hover:border-fern/45 hover:bg-mint/50 active:scale-[0.99]"
          >
            View rent & invoices for {unit.name} <ChevronRight size={15} />
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
