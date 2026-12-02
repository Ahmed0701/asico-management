import { useState } from "react"
import { useTranslation } from "react-i18next"
import { toApiError } from "@/shared/api/errors"
import { downloadExport } from "@/shared/export/downloadExport"
import type { ExportFilenameStem } from "@/shared/export/constants"
import { toast } from "@/shared/lib/toast"
import { cn } from "@/shared/lib/cn"
import Icon from "@/shared/ui/Icon"
import Menu, { MenuItem } from "@/shared/ui/Menu"
import type { ApplicationFormat } from "../api"

type Props = {
  /** The server path of the file, without the format. */
  path: string
  query?: Record<string, string | number | boolean>
  filenameStem: ExportFilenameStem
  /** The button's words; a small icon button when `compact`. */
  label: string
  compact?: boolean
  disabled?: boolean
}

/**
 * Downloads the company's Payment Application form, as Excel (the form itself, filled) or PDF: one payment's, or every
 * listed villa's in one ZIP. Shows that it is working while the file is made.
 */
export default function PaymentApplicationMenu({
  path,
  query = {},
  filenameStem,
  label,
  compact = false,
  disabled = false,
}: Props) {
  const { t } = useTranslation()
  const [busy, setBusy] = useState(false)

  const download = async (format: ApplicationFormat) => {
    setBusy(true)
    try {
      await downloadExport({ path, query, format, filenameStem })
      toast.success(t("export.downloaded"))
    } catch (err) {
      toast.error(toApiError(err).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Menu
      label={label}
      disabled={disabled || busy}
      trigger={
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-lg border border-border bg-card text-sm font-medium text-foreground transition hover:bg-muted",
            compact ? "p-1.5" : "px-3 py-1.5",
          )}
          title={label}
        >
          <Icon name="file" size={14} />
          {!compact && (busy ? t("export.inProgress") : label)}
        </span>
      }
    >
      {(close) => (
        <>
          <MenuItem
            onClick={() => {
              close()
              void download("xlsx")
            }}
          >
            {t("paymentApplication.excel")}
          </MenuItem>
          <MenuItem
            onClick={() => {
              close()
              void download("pdf")
            }}
          >
            {t("paymentApplication.pdf")}
          </MenuItem>
        </>
      )}
    </Menu>
  )
}
