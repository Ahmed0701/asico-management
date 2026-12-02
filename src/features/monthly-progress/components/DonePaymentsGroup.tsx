import { Link } from "react-router"
import { useTranslation } from "react-i18next"
import { formatBudgetDisplay } from "@/features/villas/api/budget"
import { formatDateTime } from "@/shared/lib/format"
import { Avatar } from "@/shared/list/cells"
import { Badge } from "@/shared/ui/Badge"
import { Card } from "@/shared/ui/PageHeader"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table"
import type { DonePaymentGroup } from "../api"

type Props = {
  group: DonePaymentGroup
}

/** One contractor's payments in the month: its total, and each villa's payment (the progress it covered, the amount, when, who). */
export default function DonePaymentsGroup({ group }: Props) {
  const { t, i18n } = useTranslation()
  const locale = i18n.language === "ar" ? "ar-EG-u-nu-latn" : "en-GB"
  const kwd = (minor: number) => formatBudgetDisplay(minor, "KWD", locale)
  const name = group.contractor?.name ?? t("monthlyProgress.duesNoContractor")
  const head = "px-3 py-2"

  return (
    <section data-testid="done-payments-group">
      <Card className="mb-4 overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b border-border px-4 py-3">
          <Avatar name={group.contractor?.name ?? "?"} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold" dir="auto">
              {name}
            </p>
            <p className="text-xs text-muted-foreground">
              {t("donePayments.paymentCount", { count: group.count })}
            </p>
          </div>
          <p
            className="text-base font-semibold tabular-nums text-success"
            dir="ltr"
          >
            {kwd(group.totalMinor)}
          </p>
        </div>
        <Table>
          <TableHeader>
            <TableRow className="list-head-row">
              <TableHead className={head}>
                {t("monthlyProgress.villaNumber")}
              </TableHead>
              <TableHead className={head}>
                {t("villaPayments.progress")}
              </TableHead>
              <TableHead className={`${head} text-end`}>
                {t("villaPayments.amount")}
              </TableHead>
              <TableHead className={head}>{t("villaPayments.date")}</TableHead>
              <TableHead className={head}>
                {t("villaPayments.paidBy")}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {group.payments.map((payment) => (
              <TableRow key={payment.id}>
                <TableCell className="px-3 py-2.5 text-sm">
                  <Link
                    to={`/villas/${payment.villa.id}`}
                    className="font-medium text-accent hover:underline"
                  >
                    {payment.villa.villaNumber}
                  </Link>
                  <span className="block text-xs text-muted-foreground">
                    {payment.villa.location}
                  </span>
                </TableCell>
                <TableCell className="px-3 py-2.5 text-sm tabular-nums">
                  {t("villaPayments.range", {
                    from: payment.fromRatio,
                    to: payment.ratio,
                  })}
                  {payment.manual && (
                    <span className="ms-2">
                      <Badge tone="neutral">
                        {t("villaPayments.manual.badge")}
                      </Badge>
                    </span>
                  )}
                </TableCell>
                <TableCell
                  className="px-3 py-2.5 text-end text-sm font-semibold tabular-nums"
                  dir="ltr"
                >
                  {kwd(payment.amountMinor)}
                </TableCell>
                <TableCell className="px-3 py-2.5 text-xs tabular-nums text-muted-foreground">
                  {formatDateTime(payment.paidAt)}
                </TableCell>
                <TableCell className="px-3 py-2.5 text-xs" dir="auto">
                  {payment.paidBy?.name ?? "-"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </section>
  )
}
