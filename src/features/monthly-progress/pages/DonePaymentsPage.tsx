import { Link, useSearchParams } from "react-router"
import { useTranslation } from "react-i18next"
import { formatBudgetDisplay } from "@/features/villas/api/budget"
import { toApiError } from "@/shared/api/errors"
import { Select } from "@/shared/ui/Field"
import { CardSkeleton } from "@/shared/ui/loading-skeletons"
import PageHeader, { Card } from "@/shared/ui/PageHeader"
import { useDonePaymentsQuery } from "../api"
import DonePaymentsGroup from "../components/DonePaymentsGroup"

// "2026-12" as "December 2026", in the page's language (with Latin digits).
function monthName(month: string, language: string): string {
  const [year, number] = month.split("-").map(Number)
  return new Intl.DateTimeFormat(
    language === "ar" ? "ar-EG-u-nu-latn" : "en-GB",
    {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    },
  ).format(new Date(Date.UTC(year!, number! - 1, 1)))
}

/**
 * Done Payments: the payments made to the contractors, month by month (the latest first), each month grouped by
 * contractor and then by villa number, with each contractor's total and the month's. The month is kept in the address.
 */
export default function DonePaymentsPage() {
  const { t, i18n } = useTranslation()
  const locale = i18n.language === "ar" ? "ar-EG-u-nu-latn" : "en-GB"
  const kwd = (minor: number) => formatBudgetDisplay(minor, "KWD", locale)
  const [searchParams, setSearchParams] = useSearchParams()
  const asked = searchParams.get("month") ?? undefined
  const { data, isLoading, isError, error } = useDonePaymentsQuery(asked)

  const chooseMonth = (month: string) =>
    setSearchParams(
      (params) => {
        const next = new URLSearchParams(params)
        next.set("month", month)
        return next
      },
      { replace: true },
    )

  return (
    <>
      <PageHeader
        title={t("donePayments.title")}
        subtitle={t("donePayments.subtitle")}
      />
      <Link
        to="/monthly-progress"
        className="mb-4 inline-block text-sm text-accent hover:underline"
      >
        {t("donePayments.back")}
      </Link>

      {isError ? (
        <p
          role="alert"
          className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger"
        >
          {toApiError(error).message}
        </p>
      ) : isLoading || !data ? (
        <div className="grid gap-4">
          <CardSkeleton />
          <CardSkeleton />
        </div>
      ) : data.months.length === 0 ? (
        <Card className="p-8 text-center text-sm text-muted-foreground">
          {t("donePayments.empty")}
        </Card>
      ) : (
        <>
          <Card className="mb-4 flex flex-wrap items-end justify-between gap-4 p-4">
            <div className="w-64 max-w-full">
              <Select
                label={t("donePayments.month")}
                value={data.month ?? ""}
                onChange={(e) => chooseMonth(e.target.value)}
                options={data.months.map((m) => ({
                  value: m.month,
                  label: `${monthName(m.month, i18n.language)} (${t("donePayments.paymentCount", { count: m.count })})`,
                }))}
              />
            </div>
            <div className="text-end">
              <p className="text-xs text-muted-foreground">
                {t("donePayments.monthTotal")}
              </p>
              <p
                className="text-xl font-semibold tabular-nums text-success"
                dir="ltr"
                data-testid="done-payments-total"
              >
                {kwd(data.totalMinor)}
              </p>
            </div>
          </Card>
          {data.groups.length === 0 ? (
            <Card className="p-8 text-center text-sm text-muted-foreground">
              {t("donePayments.emptyMonth")}
            </Card>
          ) : (
            data.groups.map((group) => (
              <DonePaymentsGroup
                key={group.contractor?.id ?? "none"}
                group={group}
              />
            ))
          )}
        </>
      )}
    </>
  )
}
