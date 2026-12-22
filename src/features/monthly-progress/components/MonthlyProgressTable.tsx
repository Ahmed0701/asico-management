import { PersonCell, VillaCell } from "@/shared/list/cells"
import { useTranslation } from "react-i18next"
import { formatBudgetDisplay } from "@/features/villas/api/budget"
import { cn } from "@/shared/lib/cn"
import { formatDateTime } from "@/shared/lib/format"
import Button from "@/shared/ui/Button"
import Icon from "@/shared/ui/Icon"
import { TableBodySkeleton } from "@/shared/ui/loading-skeletons"
import { Progress } from "@/shared/ui/progress"
import { Switch } from "@/shared/ui/switch"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table"
import type { MonthlyProgressItem, MonthlyProgressSortField } from "../api"
import { monthName } from "../lib/monthName"

type SortMode = "asc" | "desc" | "none"

type SortHeadProps = {
  field: MonthlyProgressSortField
  label: string
  sortOf: (field: MonthlyProgressSortField) => SortMode
  onSort: (field: MonthlyProgressSortField) => void
  end?: boolean
}

function SortHead({ field, label, sortOf, onSort, end }: SortHeadProps) {
  const mode = sortOf(field)
  return (
    <TableHead
      className={cn("px-3 py-2.5", end && "text-end")}
      aria-sort={
        mode === "desc" ? "descending" : mode === "asc" ? "ascending" : "none"
      }
    >
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-auto px-0 py-0 text-xs uppercase tracking-wide hover:bg-transparent"
        onClick={() => onSort(field)}
      >
        {label}
        <Icon
          name={
            mode === "desc" ? "sortDesc" : mode === "asc" ? "sortAsc" : "sort"
          }
          size={14}
        />
      </Button>
    </TableHead>
  )
}

type Props = {
  rows: MonthlyProgressItem[]
  loading: boolean
  sortOf: (field: MonthlyProgressSortField) => SortMode
  onSort: (field: MonthlyProgressSortField) => void
  canPay: boolean
  canUndo: boolean
  busyId: string | null
  onPay: (row: MonthlyProgressItem) => void
  onUndo: (row: MonthlyProgressItem) => void
}

/**
 * Each villa: when its open works last changed, its last payment, its progress now and the part not paid yet, its Work
 * Order Value and what its contractor is owed now, with the button to pay it.
 */
export default function MonthlyProgressTable({
  rows,
  loading,
  sortOf,
  onSort,
  canPay,
  canUndo,
  busyId,
  onPay,
  onUndo,
}: Props) {
  const { t, i18n } = useTranslation()
  const locale = i18n.language === "ar" ? "ar-EG-u-nu-latn" : "en-GB"
  const kwd = (minor: number) => formatBudgetDisplay(minor, "KWD", locale)
  // The paid toggle: shown to whoever may pay or take a payment back.
  const showToggle = canPay || canUndo
  const columnCount = 8 + (showToggle ? 1 : 0)
  const sort = { sortOf, onSort }

  return (
    <div className="list-surface overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="list-head-row">
            <SortHead
              field="villaNumber"
              label={t("monthlyProgress.villaNumber")}
              {...sort}
            />
            <TableHead className="px-3 py-2.5">
              {t("monthlyProgress.contractor")}
            </TableHead>
            <TableHead className="px-3 py-2.5">
              {t("monthlyProgress.lastUpdate")}
            </TableHead>
            <TableHead className="px-3 py-2.5">
              {t("monthlyProgress.lastPayment")}
            </TableHead>
            <SortHead
              field="current"
              label={t("monthlyProgress.current")}
              {...sort}
            />
            <SortHead
              field="unpaid"
              label={t("monthlyProgress.unpaid")}
              {...sort}
            />
            <TableHead className="px-3 py-2.5 text-end">
              {t("monthlyProgress.workOrder")}
            </TableHead>
            <SortHead
              field="due"
              label={t("monthlyProgress.due")}
              end
              {...sort}
            />
            {showToggle && (
              <TableHead className="px-3 py-2.5">
                {t("monthlyProgress.paidColumn")}
              </TableHead>
            )}
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading && rows.length === 0 ? (
            <TableBodySkeleton columns={columnCount} rows={8} />
          ) : rows.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={columnCount}
                className="list-empty px-3 py-10 text-center text-sm text-muted-foreground"
              >
                {t("monthlyProgress.empty")}
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row) => (
              <TableRow
                key={row.villa.id}
                tone={row.dueMinor > 0 ? "success" : undefined}
              >
                <TableCell className="px-3 py-3 text-sm font-medium">
                  <VillaCell
                    id={row.villa.id}
                    villaNumber={row.villa.villaNumber}
                    sub={row.villa.location}
                  />
                </TableCell>
                <TableCell className="px-3 py-3 text-sm" dir="auto">
                  <PersonCell name={row.contractor?.name} />
                </TableCell>
                <TableCell className="px-3 py-3 text-xs text-muted-foreground tabular-nums">
                  {row.lastUpdatedAt
                    ? formatDateTime(row.lastUpdatedAt)
                    : t("monthlyProgress.noWorks")}
                </TableCell>
                <TableCell className="px-3 py-3 text-xs">
                  {row.lastPayment ? (
                    <div className="grid gap-0.5">
                      <span className="font-semibold tabular-nums" dir="ltr">
                        {kwd(row.lastPayment.amountMinor)}
                      </span>
                      <span className="text-muted-foreground tabular-nums">
                        {t("monthlyProgress.paidUpTo", {
                          ratio: row.lastPayment.ratio,
                        })}
                      </span>
                      <span className="text-muted-foreground tabular-nums">
                        {formatDateTime(row.lastPayment.paidAt)}
                      </span>
                      {canUndo && (
                        <button
                          type="button"
                          className="justify-self-start text-accent hover:underline disabled:opacity-50"
                          disabled={busyId === row.villa.id}
                          onClick={() => onUndo(row)}
                        >
                          {t("monthlyProgress.undo")}
                        </button>
                      )}
                    </div>
                  ) : (
                    <span className="text-muted-foreground">
                      {t("monthlyProgress.neverPaid")}
                    </span>
                  )}
                </TableCell>
                <TableCell className="px-3 py-3">
                  <div className="flex min-w-20 items-center gap-2">
                    <Progress
                      value={row.currentProgress}
                      className="h-1.5 flex-1"
                    />
                    <span className="w-12 shrink-0 text-end text-sm tabular-nums">
                      {row.currentProgress}%
                    </span>
                  </div>
                </TableCell>
                <TableCell
                  className={cn(
                    "px-3 py-3 text-sm font-semibold tabular-nums",
                    row.unpaidProgress > 0
                      ? "text-success"
                      : "text-muted-foreground",
                  )}
                >
                  {row.unpaidProgress > 0 ? `+${row.unpaidProgress}%` : "0%"}
                </TableCell>
                <TableCell
                  className="px-3 py-3 text-end text-sm tabular-nums whitespace-nowrap"
                  dir="ltr"
                >
                  {row.workOrderMinor === null ? (
                    <span className="text-xs text-muted-foreground">
                      {t("monthlyProgress.noWorkOrder")}
                    </span>
                  ) : (
                    kwd(row.workOrderMinor)
                  )}
                </TableCell>
                <TableCell
                  className={cn(
                    "px-3 py-3 text-end text-sm font-semibold tabular-nums whitespace-nowrap",
                    row.dueMinor > 0 ? "text-success" : "text-muted-foreground",
                  )}
                  dir="ltr"
                >
                  {row.dueMinor > 0 ? kwd(row.dueMinor) : "-"}
                  {row.months.length > 0 && (
                    <ul className="mt-1 grid gap-0.5 text-xs font-normal text-muted-foreground">
                      {row.months.map((month) => (
                        <li key={month.month}>
                          {monthName(month.month, i18n.language)}
                          {row.months.length > 1 && `: ${kwd(month.dueMinor)}`}
                        </li>
                      ))}
                    </ul>
                  )}
                </TableCell>
                {showToggle && (
                  <TableCell className="px-3 py-3">
                    <PaidToggle
                      row={row}
                      canPay={canPay}
                      canUndo={canUndo}
                      busy={busyId === row.villa.id}
                      onPay={onPay}
                      onUndo={onUndo}
                    />
                  </TableCell>
                )}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  )
}

type PaidToggleProps = {
  row: MonthlyProgressItem
  canPay: boolean
  canUndo: boolean
  busy: boolean
  onPay: (row: MonthlyProgressItem) => void
  onUndo: (row: MonthlyProgressItem) => void
}

/**
 * A villa's paid toggle: on ("Paid") once its last payment covers its progress now, off ("Not paid") while money is owed.
 * Switching it on pays what is owed; switching it off takes the last payment back. Both ask first. It cannot be switched
 * on with nothing to pay (no progress since the last payment, or no Work Order Value).
 */
function PaidToggle({
  row,
  canPay,
  canUndo,
  busy,
  onPay,
  onUndo,
}: PaidToggleProps) {
  const { t } = useTranslation()
  const paid = row.lastPayment !== null && row.unpaidProgress <= 0
  // A villa whose work is stopped cannot be paid: it says so in place of the toggle.
  if (!paid && row.workStopped) {
    return (
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-danger-soft px-2 py-1 text-xs font-medium text-danger">
        {t("villas.workStop.payBlocked")}
      </span>
    )
  }
  const canSwitch = paid ? canUndo : canPay && row.dueMinor > 0
  const label = t(paid ? "monthlyProgress.undoOf" : "monthlyProgress.payOf", {
    name: row.villa.villaNumber,
  })
  return (
    <label className="inline-flex items-center gap-2 whitespace-nowrap">
      <Switch
        checked={paid}
        disabled={!canSwitch || busy}
        aria-label={label}
        title={label}
        onCheckedChange={(next) => (next ? onPay(row) : onUndo(row))}
        className="data-[state=checked]:bg-success"
      />
      <span
        className={cn(
          "text-xs font-medium",
          paid ? "text-success" : "text-muted-foreground",
        )}
      >
        {t(paid ? "monthlyProgress.paidState" : "monthlyProgress.notPaidState")}
      </span>
    </label>
  )
}
