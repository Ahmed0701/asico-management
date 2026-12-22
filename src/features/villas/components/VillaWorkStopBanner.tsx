import { OctagonX } from "lucide-react"
import { useTranslation } from "react-i18next"
import { formatDateTime } from "@/shared/lib/format"
import Button from "@/shared/ui/Button"
import type { VillaWorkStop } from "../api"

/** The red notice at the top of a stopped villa's page: since when, by whom and why, and the button that starts it. */
export default function VillaWorkStopBanner({
  workStop,
  canStop,
  pending,
  onResume,
}: {
  workStop: VillaWorkStop
  canStop: boolean
  pending: boolean
  onResume: () => void
}) {
  const { t } = useTranslation()
  const date = formatDateTime(workStop.at)
  return (
    <section
      role="status"
      aria-label={t("villas.workStop.title")}
      className="relative mb-4 overflow-hidden rounded-2xl border border-danger/40 bg-danger-soft p-4 shadow-sm sm:p-5"
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 start-0 w-1.5 bg-danger"
      />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid size-10 shrink-0 animate-pulse place-items-center rounded-xl bg-danger text-white shadow-sm shadow-danger/30 motion-reduce:animate-none">
            <OctagonX size={20} strokeWidth={2} aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-danger">
              {t("villas.workStop.title")}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {workStop.by
                ? t("villas.workStop.since", { date, name: workStop.by.name })
                : t("villas.workStop.sinceNoUser", { date })}
            </p>
            <p className="mt-2 text-sm font-medium" dir="auto">
              <span className="text-muted-foreground">
                {t("villas.workStop.reason")}:{" "}
              </span>
              {workStop.reason}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              {t("villas.workStop.hint")}
            </p>
          </div>
        </div>
        {canStop && (
          <Button
            variant="success"
            icon="check"
            size="sm"
            disabled={pending}
            onClick={onResume}
          >
            {t("villas.workStop.resume")}
          </Button>
        )}
      </div>
    </section>
  )
}
