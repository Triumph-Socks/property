import type {
  AppState,
  RentRecord,
  RentStatus,
  Tenant,
  Unit,
  UtilityBill,
} from './types';

export const TODAY = '2026-03-14';
export const DUE_DAY = 15;

export const dueIso = (month: string) => `${month}-${String(DUE_DAY).padStart(2, '0')}`;

/* ---------- formatting ---------- */

export const fmtRs = (n: number) => 'Rs ' + Math.round(n).toLocaleString('en-US');

export const fmtRsShort = (n: number) => {
  if (Math.abs(n) >= 1000) {
    const k = n / 1000;
    return 'Rs ' + (Number.isInteger(k) ? k : k.toFixed(1)) + 'k';
  }
  return 'Rs ' + Math.round(n);
};

export const fmtDate = (iso: string) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

export const fmtDateFull = (iso: string) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

export const monthLabel = (m: string) => {
  const [y, mm] = m.split('-').map(Number);
  return new Date(y, mm - 1, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
};

export const monthShort = (m: string) => {
  const [y, mm] = m.split('-').map(Number);
  return new Date(y, mm - 1, 1).toLocaleDateString('en-GB', { month: 'short' });
};

export const uid = () => Math.random().toString(36).slice(2, 10);

export const addMonths = (iso: string, n: number) => {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1 + n, Math.min(d, 28));
  return dt.toISOString().slice(0, 10);
};

/* ---------- rent ---------- */

export const paidOf = (r: RentRecord) => r.payments.reduce((s, p) => s + p.amount, 0);
export const totalOf = (r: RentRecord) => r.billed + r.utilityCharge;
export const balanceOf = (r: RentRecord) => Math.max(0, totalOf(r) - paidOf(r));

export function rentStatus(r: RentRecord): RentStatus {
  const p = paidOf(r);
  if (p >= r.billed) return 'paid';
  if (p > 0) return 'partial';
  return TODAY > dueIso(r.month) ? 'overdue' : 'pending';
}

export const STATUS_SEVERITY: Record<RentStatus, number> = {
  overdue: 0,
  partial: 1,
  pending: 2,
  paid: 3,
  vacant: 4,
};

export const tenantOfUnit = (s: AppState, u: Unit): Tenant | null =>
  u.tenantId ? s.tenants.find((t) => t.id === u.tenantId) ?? null : null;

export const recordFor = (s: AppState, unitId: string, month?: string) =>
  s.rents.find((r) => r.unitId === unitId && r.month === (month ?? s.currentCycle));

/* ---------- utility split engine ---------- */

export interface SplitResult {
  shares: Record<string, number>;
  allocable: number;
  weightSum: number;
  basisLabel: string;
}

export function splitShares(bill: UtilityBill, units: Unit[], tenants: Tenant[]): SplitResult {
  const occupied = units.filter((u) => u.tenantId);
  const allocable = Math.max(0, Math.round(bill.total - bill.commonDeduct));
  const weights: Record<string, number> = {};

  if (bill.method === 'meter') {
    occupied.forEach((u) => (weights[u.id] = Math.max(0, bill.readings[u.id] ?? 0)));
  } else if (bill.method === 'percent') {
    occupied.forEach((u) => (weights[u.id] = Math.max(0, bill.percents[u.id] ?? 0)));
  } else if (bill.method === 'heads') {
    occupied.forEach((u) => {
      const t = tenants.find((x) => x.id === u.tenantId);
      weights[u.id] = t ? t.heads : 1;
    });
  } else {
    occupied.forEach((u) => (weights[u.id] = 1));
  }

  let weightSum = Object.values(weights).reduce((a, b) => a + b, 0);
  if (weightSum === 0) {
    occupied.forEach((u) => (weights[u.id] = 1));
    weightSum = occupied.length || 1;
  }

  const raw: Record<string, number> = {};
  const floors: Record<string, number> = {};
  let floorSum = 0;
  occupied.forEach((u) => {
    const r = (allocable * weights[u.id]) / weightSum;
    raw[u.id] = r;
    floors[u.id] = Math.floor(r);
    floorSum += floors[u.id];
  });

  let leftover = allocable - floorSum;
  const byFraction = [...occupied]
    .sort((a, b) => raw[b.id] - floors[b.id] - (raw[a.id] - floors[a.id]))
    .map((u) => u.id);
  while (leftover > 0 && byFraction.length) {
    floors[byFraction[leftover % byFraction.length]] += 1;
    leftover -= 1;
  }

  const basisLabel =
    bill.method === 'meter'
      ? 'sub-meter readings (units)'
      : bill.method === 'percent'
        ? 'fixed percentage split'
        : bill.method === 'heads'
          ? 'occupant headcount'
          : 'equal split';

  return { shares: floors, allocable, weightSum, basisLabel };
}

/* ---------- monthly P&L ---------- */

export interface MonthStats {
  billed: number;
  collected: number;
  outstanding: number;
  utilBilled: number;
  subsidy: number;
  repairs: number;
  taxes: number;
  net: number;
}

export function monthStats(s: AppState): MonthStats {
  const cycle = s.currentCycle;
  const recs = s.rents.filter((r) => r.month === cycle);
  const billed = recs.reduce((a, r) => a + r.billed, 0);
  const collected = recs.reduce((a, r) => a + paidOf(r), 0);
  const utilBilled = recs.reduce((a, r) => a + r.utilityCharge, 0);
  const subsidy = s.bills.filter((b) => b.cycle === cycle).reduce((a, b) => a + b.commonDeduct, 0);
  const repairs = s.tickets
    .filter((t) => t.responsibility === 'landlord' && t.status === 'done' && t.date.startsWith(cycle))
    .reduce((a, t) => a + t.cost, 0);
  const taxes = s.taxes
    .filter((t) => t.status === 'paid' && (t.paidOn ?? '').startsWith(cycle))
    .reduce((a, t) => a + t.amount, 0);
  return {
    billed,
    collected,
    outstanding: Math.max(0, billed - collected),
    utilBilled,
    subsidy,
    repairs,
    taxes,
    net: collected - subsidy - repairs - taxes,
  };
}

export function netSeries(s: AppState): { label: string; net: number }[] {
  const hist = s.history.map((h) => ({
    label: monthShort(h.month),
    net: h.gross - h.subsidy - h.repairs - h.taxes,
  }));
  return [...hist, { label: monthShort(s.currentCycle), net: monthStats(s).net }];
}

/* ---------- alerts ---------- */

export interface Alert {
  id: string;
  tone: 'rose' | 'amber' | 'sky' | 'slate';
  text: string;
  sub: string;
  amount?: number;
  go: 'rent' | 'bills' | 'ops' | 'units';
  unitId?: string;
  opsTab?: string;
}

export function buildAlerts(s: AppState): Alert[] {
  const out: Alert[] = [];
  const cycle = s.currentCycle;

  s.units.forEach((u) => {
    const rec = recordFor(s, u.id);
    const t = tenantOfUnit(s, u);
    if (!rec || !t) return;
    const st = rentStatus(rec);
    if (st === 'overdue') {
      const feb = s.rents.find((r) => r.unitId === u.id && r.month < cycle && paidOf(r) < r.billed);
      const months = feb ? 2 : 1;
      out.push({
        id: 'ov-' + u.id,
        tone: 'rose',
        text: `${u.name} — rent overdue${months > 1 ? ` · ${months} months` : ''}`,
        sub: feb
          ? `${t.name} · ${fmtRs(rec.billed - paidOf(rec) + (feb.billed - paidOf(feb)))} arrears`
          : `${t.name} · no payment after ${fmtDate(dueIso(rec.month))}`,
        amount: rec.billed - paidOf(rec) + (feb ? feb.billed - paidOf(feb) : 0),
        go: 'rent',
        unitId: u.id,
      });
    } else if (st === 'partial') {
      out.push({
        id: 'pt-' + u.id,
        tone: 'amber',
        text: `${u.name} — partial payment`,
        sub: `${t.name} · balance ${fmtRs(balanceOf(rec))}`,
        amount: balanceOf(rec),
        go: 'rent',
        unitId: u.id,
      });
    } else if (st === 'pending') {
      out.push({
        id: 'pd-' + u.id,
        tone: 'sky',
        text: `${u.name} — rent not logged yet`,
        sub: `${t.name} · due ${fmtDate(dueIso(cycle))}`,
        amount: rec.billed,
        go: 'rent',
        unitId: u.id,
      });
    }
  });

  s.bills
    .filter((b) => b.cycle === cycle && !b.applied)
    .forEach((b) =>
      out.push({
        id: 'bill-' + b.id,
        tone: 'amber',
        text: `${b.kind[0].toUpperCase() + b.kind.slice(1)} master bill unallocated`,
        sub: `${fmtRs(b.total)} waiting to be split across units`,
        amount: b.total,
        go: 'bills',
      }),
    );

  s.taxes
    .filter((t) => t.status !== 'paid' && t.due < addMonths(cycle + '-01', 2))
    .forEach((t) =>
      out.push({
        id: 'tax-' + t.id,
        tone: t.due <= cycle + '-28' ? 'amber' : 'slate',
        text: t.period,
        sub: `due ${fmtDate(t.due)} · ${t.kind}`,
        amount: t.amount,
        go: 'ops',
        opsTab: 'taxes',
      }),
    );

  s.legal
    .filter((c) => c.stage < 3)
    .forEach((c) => {
      const t = s.tenants.find((x) => x.id === c.tenantId);
      out.push({
        id: 'leg-' + c.id,
        tone: 'rose',
        text: 'Legal — next step pending',
        sub: `${t?.name ?? 'Tenant'} · ${c.subject}`,
        go: 'ops',
        opsTab: 'legal',
      });
    });

  const rank = { rose: 0, amber: 1, sky: 2, slate: 3 } as const;
  return out.sort((a, b) => rank[a.tone] - rank[b.tone]);
}

/* ---------- activity feed ---------- */

export interface Activity {
  id: string;
  date: string;
  icon: 'pay' | 'tool' | 'scale' | 'bill' | 'tax';
  text: string;
  amount?: number;
}

export function activityFeed(s: AppState): Activity[] {
  const acts: Activity[] = [];
  s.rents.forEach((r) => {
    const u = s.units.find((x) => x.id === r.unitId);
    const t = u ? tenantOfUnit(s, u) : null;
    r.payments.forEach((p) =>
      acts.push({
        id: 'pay-' + p.id,
        date: p.date,
        icon: 'pay',
        text: `Rent ${p.amount >= r.billed ? 'paid' : 'part-payment'} · ${u?.name ?? r.unitId} (${t?.name ?? '—'})`,
        amount: p.amount,
      }),
    );
  });
  s.tickets
    .filter((t) => t.status === 'done')
    .forEach((t) =>
      acts.push({
        id: 'tk-' + t.id,
        date: t.date,
        icon: 'tool',
        text: `Repair completed · ${t.title}`,
        amount: t.cost,
      }),
    );
  s.bills
    .filter((b) => b.applied && b.appliedOn)
    .forEach((b) =>
      acts.push({
        id: 'bl-' + b.id,
        date: b.appliedOn as string,
        icon: 'bill',
        text: `${b.kind[0].toUpperCase() + b.kind.slice(1)} bill split applied to invoices`,
        amount: b.total,
      }),
    );
  s.legal.forEach((c) =>
    c.entries.forEach((e) =>
      acts.push({
        id: 'lg-' + e.id,
        date: e.date,
        icon: 'scale',
        text: `Legal · ${e.label}`,
        amount: e.fee || undefined,
      }),
    ),
  );
  return acts.sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 8);
}

/* ---------- lease builder ---------- */

export interface LeaseSection {
  title: string;
  body: string;
}

export function buildLease(
  s: AppState,
  tenantId: string,
  opts: { term: number; start: string },
): {
  tenant: Tenant;
  unit: Unit;
  deposit: number;
  sections: LeaseSection[];
  start: string;
  end: string;
} | null {
  const tenant = s.tenants.find((t) => t.id === tenantId);
  if (!tenant) return null;
  const unit = s.units.find((u) => u.tenantId === tenantId);
  if (!unit) return null;
  const dep = s.deposits.find((d) => d.unitId === unit.id);
  const deposit = dep ? dep.collected : unit.rent * 2;
  const end = addMonths(opts.start, opts.term);

  const sections: LeaseSection[] = [
    {
      title: 'Parties',
      body: `This agreement is made between ${s.compound.landlord} (hereinafter "the Landlord"), owner of ${s.compound.name}, ${s.compound.place}, and ${tenant.name}, holder of NIC ${tenant.nic} (hereinafter "the Tenant").`,
    },
    {
      title: 'Premises',
      body: `The Landlord lets to the Tenant ${unit.name} (${unit.label}), a ${unit.kind} of approximately ${unit.sqm} m² within the compound, together with the fixtures listed in the move-in inspection register and electricity sub-meter ${unit.meterNo}.`,
    },
    {
      title: 'Term',
      body: `The tenancy begins on ${fmtDateFull(opts.start)} and continues for ${opts.term} months, ending on ${fmtDateFull(end)}, renewable by written mutual consent.`,
    },
    {
      title: 'Rent & Key Money',
      body: `Monthly rent is ${fmtRs(unit.rent)}, payable on or before the ${DUE_DAY}th of each month. The Tenant has paid key money of ${fmtRs(deposit)} as a refundable security deposit; it is held against unpaid rent, unpaid utility shares, or damage beyond fair wear and tear, and the balance is refunded within 14 days of vacancy.`,
    },
    {
      title: 'Utilities',
      body: `The Tenant pays a monthly share of compound master bills (electricity, water, waste) computed from sub-meter ${unit.meterNo}, an allocated percentage, or occupant headcount, and appended to the rent invoice each cycle.`,
    },
    {
      title: 'Maintenance & Access',
      body: `The Tenant keeps the premises clean and reports defects promptly. Structural repairs remain the Landlord's cost; damage caused by the Tenant or guests is deducted from the deposit or billed. The Landlord may enter with 24-hour notice, or immediately in emergency.`,
    },
    {
      title: 'Termination',
      body: `Either party may terminate with one calendar month's written notice. Non-payment of rent for 14 days past the due date, or breach of any clause, entitles the Landlord to terminate and pursue recovery through the steps recorded in the legal action log.`,
    },
  ];

  s.clauses
    .filter((c) => s.activeClauseIds.includes(c.id))
    .forEach((c) => sections.push({ title: c.title, body: c.body }));

  return { tenant, unit, deposit, sections, start: opts.start, end };
}

export function leaseSummaryText(s: AppState, lease: NonNullable<ReturnType<typeof buildLease>>) {
  const active = s.clauses.filter((c) => s.activeClauseIds.includes(c.id));
  const lines = [
    '*TENANCY AGREEMENT — SUMMARY*',
    `${s.compound.name}, ${s.compound.place}`,
    '',
    `Tenant: ${lease.tenant.name} (NIC ${lease.tenant.nic})`,
    `Unit: ${lease.unit.name} — ${lease.unit.label}`,
    `Rent: ${fmtRs(lease.unit.rent)} / month (due by the ${DUE_DAY}th)`,
    `Key money held: ${fmtRs(lease.deposit)}`,
    `Term: ${lease.start} → ${lease.end}`,
    '',
    '*Attached clauses:*',
    ...active.map((c, i) => `${i + 1}. ${c.title}`),
    '',
    '_Generated with EstatePulse. Full printed agreement available on request._',
  ];
  return lines.join('\n');
}

/* ---------- messages ---------- */

export const waLink = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`;

export function receiptText(s: AppState, unitId: string) {
  const u = s.units.find((x) => x.id === unitId);
  const r = recordFor(s, unitId);
  const t = u ? tenantOfUnit(s, u) : null;
  if (!u || !r || !t) return '';
  const lines = [
    '*RENT RECEIPT — ' + s.compound.name.toUpperCase() + '*',
    monthLabel(r.month),
    '',
    `Unit: ${u.name} (${u.label})`,
    `Tenant: ${t.name}`,
    `Rent: ${fmtRs(r.billed)}`,
    r.utilityCharge > 0 ? `Utilities (${r.utilityLabel ?? 'share'}): ${fmtRs(r.utilityCharge)}` : '',
    `Total due: ${fmtRs(totalOf(r))}`,
    ...r.payments.map((p) => `Paid ${fmtDate(p.date)} via ${p.method}: ${fmtRs(p.amount)}`),
    `Balance: ${fmtRs(balanceOf(r))}`,
    '',
    'Thank you — ' + s.compound.landlord,
  ];
  return lines.filter(Boolean).join('\n');
}

export function reminderText(s: AppState, unitId: string) {
  const u = s.units.find((x) => x.id === unitId);
  const r = recordFor(s, unitId);
  const t = u ? tenantOfUnit(s, u) : null;
  if (!u || !r || !t) return '';
  const st = rentStatus(r);
  return [
    `Dear ${t.name.split(' ').slice(-1)[0]}, a friendly reminder from ${s.compound.name}:`,
    st === 'overdue'
      ? `rent of ${fmtRs(balanceOf(r))} for ${monthLabel(r.month)} is now overdue (due ${fmtDate(dueIso(r.month))}).`
      : `rent of ${fmtRs(balanceOf(r))} for ${monthLabel(r.month)} is due by ${fmtDate(dueIso(r.month))}.`,
    r.utilityCharge > 0 ? `(Includes ${fmtRs(r.utilityCharge)} utility share.)` : '',
    `Kindly arrange payment to ${s.compound.landlord}. Thank you.`,
  ]
    .filter(Boolean)
    .join('\n');
}
