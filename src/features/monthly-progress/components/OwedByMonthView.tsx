import { useState } from "react"
import { useTranslation } from "react-i18next"
import { CalendarDays } from "lucide-react"
import { formatBudgetDisplay } from "@/features/villas/api/budget"
import { toApiError } from "@/shared/api/errors"
import { cn } from "@/shared/lib/cn"
import { toast } from "@/shared/lib/toast"
import { VillaCell } from "@/shared/list/cells"
import Button from "@/shared/ui/Button"
import { CardSkeleton } from "@/shared/ui/loading-skeletons"
import { ConfirmModal } from "@/shared/ui/Modal"
import { Card } from "@/shared/ui/PageHeader"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table"
import {
  useOwedByMonthQuery,
  usePayVillaMutation,
  type OwedByMonthFilters,
  type OwedByMonthRow,
} from "../api"
import { monthName } from "../lib/monthName"

type Props = {
  filters: OwedByMonthFilters
  canPay: boolean
}

type Paying = {
  row: OwedByMonthRow
  month: string
}

/**
 * What is owed, arranged by the month the work was finished in, the oldest month first: each month its villas with the
 * progress finished in it and what that is worth, and the month's total. A villa's later months wait for its oldest one:
 * only that one can be paid now.
 */
export default function OwedByMonthView({ filters, canPay }: Props) {
  const { t, i18n } = useTranslation()
  const locale = i18n.language === "ar" ? "ar-EG-u-nu-latn" : "en-GB"
  const kwd = (minor: number) => formatBudgetDisplay(minor, "KWD", locale)
  const { data, isLoading, isError, error } = useOwedByMonthQuery(filters)
  const pay = usePayVillaMutation()
  const [paying, setPaying] = useState<Paying | null>(null)

  const confirmPay = async () => {
    if (!paying) return
    try {
      const payment = await pay.mutateAsync(paying.row.villa.id)
      toast.success(
        t("monthlyProgress.paid", {
          amount: kwd(payment.amountMinor),
          name: paying.row.villa.villaNumber,
        }),
      )
    } catch (err) {
      toast.error(toApiError(err).message)
    } finally {
      setPaying(null)
    }
  }

  if (isError) {
    return (
      <p
        role="alert"
        className="mb-3 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger"
      >
        {toApiError(error).message}
      </p>
    )
  }
  if (isLoading || !data) {
    return (
      <div className="grid gap-4">
        <CardSkeleton />
        <CardSkeleton />
      </div>
    )
  }
  if (data.months.length === 0) {
    return (
      <Card className="p-6 text-center text-sm text-muted-foreground">
        {t("monthlyProgress.byMonth.empty")}
      </Card>
    )
  }

  return (
    <div className="grid gap-4">
      {data.months.map((group) => {
        const name = monthName(group.month, i18n.language)
        return (
          <section key={group.month} aria-label={name}>
            <Card className="overflow-hidden p-0">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent">
                    <CalendarDays size={17} strokeWidth={1.9} aria-hidden />
                  </span>
                  <div>
                    <h2 className="text-sm font-semibold">{name}</h2>
                    <p className="text-xs text-muted-foreground">
                      {t("monthlyProgress.duesVillas", {
                        count: group.villaCount,
                      })}
                    </p>
                  </div>
                </div>
                <div className="text-end">
                  <p className="text-xs text-muted-foreground">
                    {t("monthlyProgress.byMonth.total")}
                  </p>
                  <p
                    className="text-lg font-semibold tabular-nums text-success"
                    dir="ltr"
                  >
                    {kwd(group.dueMinor)}
                  </p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="px-3 py-2.5">
                        {t("monthlyProgress.villaNumber")}
                      </TableHead>
                      <TableHead className="px-3 py-2.5">
                        {t("monthlyProgress.contractor")}
                      </TableHead>
                      <TableHead className="px-3 py-2.5">
                        {t("monthlyProgress.byMonth.progress")}
                      </TableHead>
                      <TableHead className="px-3 py-2.5 text-end">
                        {t("monthlyProgress.due")}
                      </TableHead>
                      {canPay && <TableHead className="px-3 py-2.5" />}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {group.rows.map((row) => (
                      <TableRow key={row.villa.id}>
                        <TableCell className="px-3 py-3">
                          <VillaCell
                            id={row.villa.id}
                            villaNumber={row.villa.villaNumber}
                            sub={row.villa.location}
                          />
                        </TableCell>
                        <TableCell className="px-3 py-3 text-sm">
                          {row.contractor?.name ?? (
                            <span className="text-muted-foreground">
                              {t("monthlyProgress.duesNoContractor")}
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="px-3 py-3 text-sm tabular-nums">
                          {t("monthlyProgress.byMonth.range", {
                            from: row.fromRatio,
                            to: row.toRatio,
                          })}
                        </TableCell>
                        <TableCell
                          className={cn(
                            "px-3 py-3 text-end text-sm font-semibold tabular-nums whitespace-nowrap",
                            row.dueMinor > 0
                              ? "text-success"
                              : "text-muted-foreground",
                          )}
                          dir="ltr"
                        >
                          {row.workOrderMinor === null ? (
                            <span className="text-xs font-normal">
                              {t("monthlyProgress.noWorkOrder")}
                            </span>
                          ) : (
                            kwd(row.dueMinor)
                          )}
                        </TableCell>
                        {canPay && (
                          <TableCell className="px-3 py-3 text-end">
                            {row.payableNow ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="primary"
                                disabled={row.dueMinor <= 0 || pay.isPending}
                                aria-label={t("monthlyProgress.payOf", {
                                  name: row.villa.villaNumber,
                                })}
                                onClick={() =>
                                  setPaying({ row, month: group.month })
                                }
                              >
                                {t("monthlyProgress.pay")}
                              </Button>
                            ) : row.workStopped ? (
                              <span className="whitespace-nowrap rounded-md bg-danger-soft px-2 py-1 text-xs font-medium text-danger">
                                {t("villas.workStop.payBlocked")}
                              </span>
                            ) : (
                              <span className="text-xs text-muted-foreground">
                                {t("monthlyProgress.byMonth.waits")}
                              </span>
                            )}
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </Card>
          </section>
        )
      })}

      <ConfirmModal
        open={paying !== null}
        onClose={() => setPaying(null)}
        onConfirm={confirmPay}
        closeOnConfirm={false}
        title={t("monthlyProgress.payTitle")}
        confirmLabel={t("monthlyProgress.pay")}
        confirmVariant="primary"
        message={
          paying
            ? t("monthlyProgress.payBody", {
                amount: kwd(paying.row.dueMinor),
                contractor:
                  paying.row.contractor?.name ??
                  t("monthlyProgress.duesNoContractor"),
                name: paying.row.villa.villaNumber,
                month: monthName(paying.month, i18n.language),
                from: paying.row.fromRatio,
                to: paying.row.toRatio,
              })
            : ""
        }
        confirmPending={pay.isPending}
      />
    </div>
  )
}
