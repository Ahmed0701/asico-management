import type { PaginatedMeta } from "@/shared/api/types"

export type MonthlyProgressVilla = {
  id: string
  villaNumber: string
  location: string
}

export type MonthlyProgressContractor = {
  id: string
  name: string
}

export type PersonRef = {
  id: string
  name: string
}

/** A payment to a villa's contractor for its progress. `ratio` is the progress paid up to (0 to 100). */
export type ProgressPayment = {
  id: string
  ratio: number
  amountMinor: number
  workOrderMinor: number
  paidAt: string
  contractor: MonthlyProgressContractor | null
  paidBy: PersonRef | null
  /** Entered by hand (a payment made before the system). */
  manual: boolean
  note: string | null
  /** The month whose finished work it paid for ("2026-11"); null for older and hand-entered payments. */
  workMonth: string | null
}

/** A payment made before the system: its day (YYYY-MM-DD), the progress it paid up to, the amount in KWD fils, the
 * contractor (the villa's own when left out, null for none) and a note. */
export type ManualPaymentInput = {
  paidOn: string
  ratio: number
  amountMinor: number
  contractorId?: string | null
  note?: string | null
}

/** One payment in a villa's payment history, with the progress it was paid from (0 for the first). */
export type VillaPaymentHistoryItem = ProgressPayment & { fromRatio: number }

/** A villa's payments together, and where it stands now. Amounts in KWD fils. */
export type VillaPaymentHistorySummary = {
  count: number
  totalPaidMinor: number
  paidProgress: number
  currentProgress: number
  unpaidProgress: number
  workOrderMinor: number | null
  dueMinor: number
  /** What is owed month by month, the oldest first. */
  months: OwedMonth[]
}

export type VillaPaymentHistory = {
  data: VillaPaymentHistoryItem[]
  summary: VillaPaymentHistorySummary
}

/**
 * One month a villa's contractor is owed for: the progress finished in it, and what that is worth (KWD fils). The months
 * are paid one by one, the oldest first.
 */
export type OwedMonth = {
  /** "2026-11" */
  month: string
  fromRatio: number
  toRatio: number
  dueMinor: number
}

/**
 * One villa: its progress now and when its open works last changed, its last payment, and what its contractor is owed
 * month by month (each month the progress finished in it, times the Work Order Value).
 */
export type MonthlyProgressItem = {
  villa: MonthlyProgressVilla
  contractor: MonthlyProgressContractor | null
  currentProgress: number
  lastUpdatedAt: string | null
  lastPayment: ProgressPayment | null
  paidProgress: number
  unpaidProgress: number
  /** KWD fils; null when not entered on the Villa Budget. */
  workOrderMinor: number | null
  /** KWD fils, all months together. */
  dueMinor: number
  /** What is owed month by month, the oldest first. */
  months: OwedMonth[]
  /** The villa's work is stopped: nothing can be paid on it until it is started again. */
  workStopped: boolean
}

/** One contractor: its villas with something owed, and the total. */
export type MonthlyContractorDue = {
  contractor: MonthlyProgressContractor | null
  villaCount: number
  dueMinor: number
}

export type MonthlyProgressSummary = {
  villaCount: number
  owedCount: number
  totalDueMinor: number
  /** Villas with unpaid progress but no Work Order Value. */
  missingWorkOrderCount: number
  contractors: MonthlyContractorDue[]
}

/** One villa in a work month: the progress finished in that month and what it is worth (KWD fils). */
export type OwedByMonthRow = {
  villa: MonthlyProgressVilla
  contractor: MonthlyProgressContractor | null
  fromRatio: number
  toRatio: number
  dueMinor: number
  workOrderMinor: number | null
  /** The villa's oldest owed month, on a villa that is not stopped: the one paying the villa pays now. */
  payableNow: boolean
  /** The villa's work is stopped: none of its months can be paid until it is started again. */
  workStopped: boolean
}

/** One work month: its villas (by villa number) and their total. */
export type OwedMonthGroup = {
  month: string
  villaCount: number
  dueMinor: number
  rows: OwedByMonthRow[]
}

/** What is owed grouped by work month, the oldest first. */
export type OwedByMonth = {
  months: OwedMonthGroup[]
  totalDueMinor: number
}

/** The filters the by-month view shares with the list. */
export type OwedByMonthFilters = {
  search?: string
  contractorId?: string
}

export type MonthlyProgressParams = {
  page: number
  limit: number
  search?: string
  sort?: string
  /** Only the villas with unpaid progress. */
  owed?: boolean
  contractorId?: string
}

export type MonthlyProgressResponse = {
  data: MonthlyProgressItem[]
  meta: PaginatedMeta
  summary: MonthlyProgressSummary
}

export type MonthlyProgressSortField = "villaNumber" | "current" | "unpaid" | "due"

/** The file a Payment Application form comes as. */
export type ApplicationFormat = "xlsx" | "pdf"

/** A contractor's month paid in one go: how many villas, the total, and each payment. */
export type ContractorMonthPayment = {
  count: number
  totalMinor: number
  payments: ProgressPayment[]
}

/** A month with payments: how many, and their total. */
export type DonePaymentMonth = {
  /** "2026-12" */
  month: string
  count: number
  totalMinor: number
}

/** A payment made, on the Done Payments page: the progress it covered, from the payment before it. */
export type DonePayment = {
  id: string
  villa: MonthlyProgressVilla
  fromRatio: number
  ratio: number
  amountMinor: number
  workOrderMinor: number
  paidAt: string
  paidBy: DonePaymentRecorder | null
  manual: boolean
  note: string | null
}

/** Who recorded a payment. */
export type DonePaymentRecorder = {
  id: string
  name: string
}

/** One contractor's payments in the month (no contractor: null). */
export type DonePaymentGroup = {
  contractor: MonthlyProgressContractor | null
  count: number
  totalMinor: number
  payments: DonePayment[]
}

/** The Done Payments page: the months with payments, and the month shown, by contractor. */
export type DonePayments = {
  months: DonePaymentMonth[]
  month: string | null
  totalMinor: number
  groups: DonePaymentGroup[]
}
