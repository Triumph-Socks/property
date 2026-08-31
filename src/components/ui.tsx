import { useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, ChevronsLeftRight, X } from 'lucide-react';
import type { RentStatus } from '../lib/types';

/* ---------- hooks ---------- */

export function useCountUp(target: number, dur = 900) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / dur);
      setV(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, dur]);
  return v;
}

/* ---------- primitives ---------- */

const TONES: Record<string, string> = {
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-600/20',
  amber: 'bg-amber-50 text-amber-700 border-amber-600/25',
  rose: 'bg-rose-50 text-rose-700 border-rose-600/20',
  sky: 'bg-sky-50 text-sky-700 border-sky-600/20',
  slate: 'bg-slate-100 text-slate-600 border-slate-300/70',
  pine: 'bg-mint text-pine border-emerald-900/15',
};

export function Pill({
  tone = 'slate',
  dot,
  children,
  className = '',
}: {
  tone?: keyof typeof TONES;
  dot?: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.08em] ${TONES[tone]} ${className}`}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export const STATUS_META: Record<RentStatus, { label: string; tone: keyof typeof TONES }> = {
  paid: { label: 'Paid', tone: 'emerald' },
  partial: { label: 'Partial', tone: 'sky' },
  pending: { label: 'Pending', tone: 'amber' },
  overdue: { label: 'Overdue', tone: 'rose' },
  vacant: { label: 'Vacant', tone: 'slate' },
};

export function StatusPill({ status }: { status: RentStatus }) {
  const m = STATUS_META[status];
  return (
    <Pill tone={m.tone} dot>
      {m.label}
    </Pill>
  );
}

export function Seg<T extends string>({
  gid,
  value,
  onChange,
  options,
  className = '',
}: {
  gid: string;
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: ReactNode }[];
  className?: string;
}) {
  return (
    <div className={`inline-flex w-full items-stretch gap-0.5 rounded-[0.65rem] border border-line bg-slate-900/[0.045] p-1 ${className}`}>
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`relative flex-1 rounded-[0.5rem] px-2 py-1.5 text-[13px] font-semibold transition-colors ${
            value === o.value ? 'text-pine-deep' : 'text-slate-500 hover:text-ink'
          }`}
        >
          {value === o.value && (
            <motion.span
              layoutId={`seg-${gid}`}
              className="absolute inset-0 rounded-[0.5rem] border border-line bg-paper shadow-sm"
              transition={{ type: 'spring', stiffness: 550, damping: 38 }}
            />
          )}
          <span className="relative z-10 flex items-center justify-center gap-1.5">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

export function SectionHead({ title, hint, right }: { title: string; hint?: string; right?: ReactNode }) {
  return (
    <div className="mb-2.5 flex items-end justify-between gap-3">
      <div>
        <h2 className="font-display text-[15px] font-bold tracking-tight text-ink">{title}</h2>
        {hint && <p className="text-[12px] text-slate-500">{hint}</p>}
      </div>
      {right}
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mb-3">
      <span className="label">{label}</span>
      {children}
    </div>
  );
}

export function EmptyState({ icon, title, hint }: { icon: ReactNode; title: string; hint: string }) {
  return (
    <div className="flex flex-col items-center gap-1 py-10 text-center">
      <div className="mb-1 flex h-11 w-11 items-center justify-center rounded-full bg-mint text-fern">{icon}</div>
      <p className="text-sm font-semibold text-ink">{title}</p>
      <p className="max-w-[240px] text-[12.5px] text-slate-500">{hint}</p>
    </div>
  );
}

/* ---------- sheet ---------- */

export function Sheet({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  useEffect(() => {
    const fn = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    if (open) window.addEventListener('keydown', fn);
    return () => window.removeEventListener('keydown', fn);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button aria-label="Close" onClick={onClose} className="absolute inset-0 bg-pine-deep/50 backdrop-blur-[2px]" />
          <motion.div
            initial={{ y: '100%', opacity: 0.6 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '100%', opacity: 0.4 }}
            transition={{ type: 'spring', damping: 32, stiffness: 330 }}
            className="relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-[1.4rem] border border-line bg-paper shadow-2xl sm:max-h-[86dvh] sm:max-w-xl sm:rounded-[1.1rem]"
          >
            <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-slate-300 sm:hidden" />
            <div className="flex shrink-0 items-start justify-between gap-3 px-5 pb-3 pt-3">
              <div>
                <h3 className="font-display text-[17px] font-bold leading-tight tracking-tight">{title}</h3>
                {subtitle && <div className="mt-0.5 text-[12.5px] text-slate-500">{subtitle}</div>}
              </div>
              <button
                onClick={onClose}
                className="rounded-full border border-line bg-white/60 p-1.5 text-slate-500 transition hover:bg-mint hover:text-pine active:scale-90"
                aria-label="Close sheet"
              >
                <X size={16} />
              </button>
            </div>
            <div className="receipt-edge shrink-0" />
            <div className="grow overflow-y-auto px-5 pb-6 pt-4">{children}</div>
            {footer && (
              <div className="shrink-0 border-t border-line bg-mist/60 px-5 py-3" style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
                {footer}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------- charts ---------- */

export function Spark({ values, labels, height = 76 }: { values: number[]; labels?: string[]; height?: number }) {
  const gid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const w = 300;
  const h = height;
  const pad = 8;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v, i) => [
    pad + (i * (w - pad * 2)) / Math.max(1, values.length - 1),
    h - pad - 12 - ((v - min) / span) * (h - pad * 2 - 16),
  ]);
  const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const area = `${line} L${pts[pts.length - 1][0]},${h - 12} L${pts[0][0]},${h - 12} Z`;
  const last = pts[pts.length - 1];

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full" style={{ height }}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#34d399" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gid})`} />
      <path d={line} fill="none" stroke="#34d399" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      {labels &&
        pts.map((p, i) => (
          <text key={i} x={p[0]} y={h - 1} textAnchor="middle" fontSize="9" fontWeight={600} fill="rgba(167,243,208,0.65)">
            {labels[i]}
          </text>
        ))}
      <circle cx={last[0]} cy={last[1]} r="7" fill="#34d399" opacity="0.22">
        <animate attributeName="r" values="5;9;5" dur="2s" repeatCount="indefinite" />
      </circle>
      <circle cx={last[0]} cy={last[1]} r="3.4" fill="#34d399" stroke="#0c2a20" strokeWidth="1.4" />
    </svg>
  );
}

export function Donut({ pct, size = 116, stroke = 11, children }: { pct: number; size?: number; stroke?: number; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#dbe4de" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="#178a5b"
          strokeWidth={stroke}
          strokeLinecap="round"
          initial={{ strokeDasharray: `0 ${c}` }}
          animate={{ strokeDasharray: `${(c * Math.min(100, pct)) / 100} ${c}` }}
          transition={{ duration: 1, ease: 'easeOut', delay: 0.15 }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

export function StackedBar({ parts }: { parts: { value: number; color: string; label: string }[] }) {
  const total = parts.reduce((a, p) => a + p.value, 0) || 1;
  return (
    <div>
      <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-slate-200/70">
        {parts.map((p, i) => (
          <motion.div
            key={p.label}
            className="h-full"
            style={{ background: p.color }}
            initial={{ width: 0 }}
            animate={{ width: `${(p.value / total) * 100}%` }}
            transition={{ duration: 0.7, delay: 0.1 + i * 0.08, ease: 'easeOut' }}
          />
        ))}
      </div>
      <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1.5">
        {parts.map((p) => (
          <span key={p.label} className="flex items-center gap-1.5 text-[12px] text-slate-600">
            <span className="h-2 w-2 rounded-sm" style={{ background: p.color }} />
            {p.label}
            <b className="tnum text-ink">{((p.value / total) * 100).toFixed(0)}%</b>
          </span>
        ))}
      </div>
    </div>
  );
}

/* ---------- compare slider ---------- */

export function CompareSlider({
  a,
  b,
  aLabel = 'At move-in',
  bLabel = 'At move-out',
}: {
  a: string;
  b: string;
  aLabel?: string;
  bLabel?: string;
}) {
  const [pos, setPos] = useState(52);
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const move = (x: number) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    setPos(Math.min(94, Math.max(6, ((x - r.left) / r.width) * 100)));
  };

  return (
    <div
      ref={ref}
      onPointerDown={(e) => {
        dragging.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e.clientX);
      }}
      onPointerMove={(e) => dragging.current && move(e.clientX)}
      onPointerUp={() => (dragging.current = false)}
      onPointerCancel={() => (dragging.current = false)}
      className="relative aspect-[16/10] w-full cursor-ew-resize touch-none select-none overflow-hidden rounded-xl border border-line bg-slate-200"
    >
      <img src={b} alt={bLabel} className="absolute inset-0 h-full w-full object-cover" draggable={false} />
      <div className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${pos}%` }}>
        <img
          src={a}
          alt={aLabel}
          draggable={false}
          className="absolute inset-y-0 left-0 h-full object-cover"
          style={{ width: `${10000 / pos}%`, maxWidth: 'none' }}
        />
      </div>
      <span className="absolute left-2 top-2 rounded-full bg-fern px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-50 shadow">
        {aLabel}
      </span>
      <span className="absolute right-2 top-2 rounded-full bg-ink/70 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-100 shadow">
        {bLabel}
      </span>
      <div className="absolute inset-y-0" style={{ left: `${pos}%` }}>
        <div className="absolute inset-y-0 -ml-px w-0.5 bg-white/90 shadow-[0_0_8px_rgba(0,0,0,0.4)]" />
        <div className="absolute top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-emerald-200/50 bg-white text-pine shadow-lg">
          <ChevronsLeftRight size={16} />
        </div>
      </div>
    </div>
  );
}

/* ---------- photo viewer ---------- */

export function PhotoViewer({
  photos,
  index,
  onIndex,
  onClose,
}: {
  photos: string[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[80] flex flex-col bg-[#08130e]/95">
      <div className="flex items-center justify-between px-4 py-3 text-emerald-100">
        <span className="font-display text-sm font-semibold tracking-wide">
          {index + 1} / {photos.length}
        </span>
        <button onClick={onClose} className="rounded-full border border-emerald-400/25 p-2 transition hover:bg-emerald-400/10 active:scale-90" aria-label="Close viewer">
          <X size={18} />
        </button>
      </div>
      <div className="relative flex grow items-center justify-center overflow-hidden px-4">
        <AnimatePresence mode="wait">
          <motion.img
            key={index}
            src={photos[index]}
            alt=""
            initial={{ opacity: 0, x: 32, scale: 0.98 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: -32, scale: 0.98 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="max-h-full max-w-full rounded-lg object-contain shadow-2xl"
          />
        </AnimatePresence>
        {index > 0 && (
          <button
            onClick={() => onIndex(index - 1)}
            className="absolute left-2 rounded-full bg-emerald-50/10 p-2.5 text-emerald-100 backdrop-blur transition hover:bg-emerald-50/20 active:scale-90"
            aria-label="Previous photo"
          >
            <ChevronLeft size={20} />
          </button>
        )}
        {index < photos.length - 1 && (
          <button
            onClick={() => onIndex(index + 1)}
            className="absolute right-2 rounded-full bg-emerald-50/10 p-2.5 text-emerald-100 backdrop-blur transition hover:bg-emerald-50/20 active:scale-90"
            aria-label="Next photo"
          >
            <ChevronRight size={20} />
          </button>
        )}
      </div>
      <div className="flex gap-2 overflow-x-auto px-4 py-4 no-scrollbar" style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}>
        {photos.map((p, i) => (
          <button
            key={i}
            onClick={() => onIndex(i)}
            className={`h-14 w-20 shrink-0 overflow-hidden rounded-lg border-2 transition ${i === index ? 'border-emerald-400' : 'border-transparent opacity-50 hover:opacity-90'}`}
          >
            <img src={p} alt="" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
    </motion.div>
  );
}

/* ---------- toasts ---------- */

export function ToastHost({ toasts }: { toasts: { id: string; msg: string; tone: 'ok' | 'warn' }[] }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-[95] flex flex-col items-center gap-2 px-4">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ y: -18, opacity: 0, scale: 0.95 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: -12, opacity: 0, scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 500, damping: 32 }}
            className="flex items-center gap-2 rounded-full border border-emerald-400/25 bg-pine-deep px-4 py-2.5 text-[13px] font-semibold text-emerald-50 shadow-xl"
          >
            {t.tone === 'ok' ? <CheckCircle2 size={16} className="text-emerald-400" /> : <AlertTriangle size={16} className="text-amber-400" />}
            {t.msg}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/* ---------- brand icon ---------- */

export function WaIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden>
      <path d="M12 2a10 10 0 0 0-8.62 15.07L2 22l5.06-1.33A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.18-1.15l-.3-.18-3 .79.8-2.93-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.12c-.25-.12-1.47-.72-1.7-.8-.22-.08-.39-.12-.55.12-.17.25-.64.8-.78.97-.15.16-.29.18-.53.06-.25-.12-1.05-.39-2-1.23-.73-.65-1.23-1.46-1.37-1.7-.15-.25-.02-.38.1-.5.11-.12.25-.29.37-.43.12-.15.16-.25.25-.42.08-.16.04-.31-.02-.43-.06-.12-.55-1.33-.76-1.82-.2-.48-.4-.42-.55-.43h-.47c-.16 0-.43.06-.65.31-.22.25-.86.84-.86 2.05 0 1.2.88 2.37 1 2.53.12.17 1.73 2.64 4.19 3.7.58.25 1.04.4 1.4.52.58.18 1.12.16 1.54.1.47-.07 1.46-.6 1.67-1.18.2-.58.2-1.07.14-1.18-.06-.1-.22-.16-.47-.29Z" />
    </svg>
  );
}
