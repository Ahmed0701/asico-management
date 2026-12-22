import { api, unwrap } from "@/shared/api/client"
import type { ApiSuccess } from "@/shared/api/types"
import type {
  ContractorMonthPayment,
  DonePayments,
  MonthlyProgressParams,
  MonthlyProgressResponse,
  OwedByMonth,
  OwedByMonthFilters,
  ManualPaymentInput,
  ProgressPayment,
  VillaPaymentHistory,
} from "./monthly-progress.types"

export function buildMonthlyProgressQueryParams(
  params: MonthlyProgressParams,
  options?: { forExport?: boolean },
): Record<string, string | number> {
  // An export takes the filters and the sort, never a page.
  const out: Record<string, string | number> = options?.forExport
    ? {}
    : { page: params.page, limit: params.limit }
  if (params.search) out.search = params.search
  if (params.sort) out.sort = params.sort
  if (params.owed !== undefined) out.owed = params.owed ? "true" : "false"
  if (params.contractorId) out.contractorId = params.contractorId
  return out
}

export async function listMonthlyProgress(
  params: MonthlyProgressParams,
  signal?: AbortSignal,
): Promise<MonthlyProgressResponse> {
  const res = await api.get<MonthlyProgressResponse>("/monthly-progress", {
    params: buildMonthlyProgressQueryParams(params),
    signal,
  })
  return { data: res.data.data, meta: res.data.meta, summary: res.data.summary }
}

/** What is owed grouped by the month the work was finished in, the oldest month first. */
export async function getOwedByMonth(
  filters: OwedByMonthFilters,
  signal?: AbortSignal,
): Promise<OwedByMonth> {
  const params: Record<string, string> = {}
  if (filters.search) params.search = filters.search
  if (filters.contractorId) params.contractorId = filters.contractorId
  return unwrap(
    api.get<ApiSuccess<OwedByMonth>>("/monthly-progress/months", {
      params,
      signal,
    }),
  )
}

/** A villa's payments, the latest first, and what is owed now. */
export async function getVillaPaymentHistory(
  villaId: string,
  signal?: AbortSignal,
): Promise<VillaPaymentHistory> {
  const res = await api.get<VillaPaymentHistory>(
    `/villas/${villaId}/progress-payments`,
    { signal },
  )
  return { data: res.data.data, summary: res.data.summary }
}

/** Pays the villa's contractor what it is owed now. */
export async function payVilla(villaId: string): Promise<ProgressPayment> {
  return unwrap(
    api.post<ApiSuccess<ProgressPayment>>(
      `/villas/${villaId}/progress-payments`,
    ),
  )
}

/** The payments made in a month (the latest with payments when none is given), by contractor. */
export async function getDonePayments(
  month: string | undefined,
  signal?: AbortSignal,
): Promise<DonePayments> {
  return unwrap(
    api.get<ApiSuccess<DonePayments>>("/progress-payments/done", {
      params: month ? { month } : {},
      signal,
    }),
  )
}

/** Pays every villa of the contractor what it is owed now: its month. */
export async function payContractorMonth(
  contractorId: string,
): Promise<ContractorMonthPayment> {
  return unwrap(
    api.post<ApiSuccess<ContractorMonthPayment>>(
      `/contractors/${contractorId}/progress-payments`,
    ),
  )
}

/** Enters a payment made before the system. */
export async function addManualPayment(
  villaId: string,
  input: ManualPaymentInput,
): Promise<ProgressPayment> {
  return unwrap(
    api.post<ApiSuccess<ProgressPayment>>(
      `/villas/${villaId}/progress-payments/manual`,
      input,
    ),
  )
}

/** Takes back a payment: the villa's latest, or one entered by hand. */
export async function undoPayment(id: string): Promise<void> {
  await api.delete(`/progress-payments/${id}`)
}
