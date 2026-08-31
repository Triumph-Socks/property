export type TabId = 'pulse' | 'units' | 'rent' | 'bills' | 'ops' | 'lease';
export type UnitKind = 'house' | 'studio' | 'room';
export type RentStatus = 'paid' | 'partial' | 'pending' | 'overdue' | 'vacant';
export type BillKind = 'electricity' | 'water' | 'waste';
export type SplitMethod = 'meter' | 'percent' | 'heads' | 'even';

export interface Unit {
  id: string;
  kind: UnitKind;
  name: string;
  label: string;
  sqm: number;
  meterNo: string;
  rent: number;
  photos: string[];
  features: string[];
  tenantId: string | null;
}

export interface Tenant {
  id: string;
  name: string;
  nic: string;
  phone: string;
  heads: number;
  occupation: string;
  since: string;
}

export interface Payment {
  id: string;
  date: string;
  amount: number;
  method: string;
}

export interface RentRecord {
  id: string;
  unitId: string;
  month: string;
  billed: number;
  utilityCharge: number;
  utilityLabel?: string;
  payments: Payment[];
}

export interface DepositDeduction {
  id: string;
  item: string;
  cost: number;
  date: string;
}

export interface Deposit {
  unitId: string;
  collected: number;
  collectedOn: string;
  refunded: number;
  deductions: DepositDeduction[];
}

export interface UtilityBill {
  id: string;
  kind: BillKind;
  cycle: string;
  total: number;
  commonDeduct: number;
  method: SplitMethod;
  readings: Record<string, number>;
  percents: Record<string, number>;
  applied: boolean;
  appliedOn?: string;
  note?: string;
}

export type TicketStatus = 'open' | 'progress' | 'done';

export interface RepairTicket {
  id: string;
  unitId: string;
  title: string;
  detail: string;
  cost: number;
  responsibility: 'landlord' | 'tenant';
  status: TicketStatus;
  date: string;
  vendor: string;
  photo: string | null;
}

export interface TaxEntry {
  id: string;
  period: string;
  kind: string;
  amount: number;
  due: string;
  status: 'paid' | 'due' | 'upcoming';
  paidOn?: string;
}

export interface LegalCase {
  id: string;
  tenantId: string;
  unitId: string;
  subject: string;
  stage: number;
  entries: { id: string; label: string; date: string; fee: number }[];
}

export interface Clause {
  id: string;
  title: string;
  body: string;
  custom?: boolean;
}

export interface InspectionDamage {
  item: string;
  cost: number;
  deducted: boolean;
}

export interface Inspection {
  id: string;
  unitId: string;
  title: string;
  moveInDate: string;
  moveOutDate: string | null;
  inPhoto: string;
  outPhoto: string | null;
  notes: string;
  damages: InspectionDamage[];
}

export interface Compound {
  name: string;
  place: string;
  landlord: string;
}

export interface HistoryMonth {
  month: string;
  gross: number;
  subsidy: number;
  repairs: number;
  taxes: number;
}

export interface AppState {
  compound: Compound;
  currentCycle: string;
  history: HistoryMonth[];
  units: Unit[];
  tenants: Tenant[];
  rents: RentRecord[];
  deposits: Deposit[];
  bills: UtilityBill[];
  tickets: RepairTicket[];
  taxes: TaxEntry[];
  legal: LegalCase[];
  clauses: Clause[];
  activeClauseIds: string[];
  inspections: Inspection[];
}
