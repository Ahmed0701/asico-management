import { useId, useMemo } from "react"
import { useTranslation } from "react-i18next"
import { cn } from "@/shared/lib/cn"
import { toApiError } from "@/shared/api/errors"
import { Label } from "@/shared/ui/label"
import { SearchSelect } from "@/shared/ui/search-select"
import { OPTIONS_CAP, useContractorOptions } from "../api"
import { contractorFirstName } from "../lib/contractorName"

// Two contractors with the same name are told apart by the start of their id.
function optionLabel(name: string, id: string, duplicateName: boolean): string {
  if (!duplicateName) return name
  return `${name} (${id.slice(0, 6)}…)`
}

// What a choice shows: the first name, or the whole name when another contractor has the same first name (and in the
// payments, which always show the whole name).
function shownName(
  name: string,
  fullNames: boolean,
  firstNameCounts: Map<string, number>,
): string {
  if (fullNames) return name
  const first = contractorFirstName(name)
  return (firstNameCounts.get(first) ?? 0) > 1 ? name : first
}

/**
 * A contractor, in a form or as a list filter: type part of the name to find them; × clears the choice. Built like the
 * electrical engineer picker.
 */
export default function ContractorSelect({
  value,
  onChange,
  label,
  disabled,
  className,
  fullNames = false,
  // The payments show the contractors' whole names; every other page their first names.
}: {
  value: string
  onChange: (id: string) => void
  label: string
  disabled?: boolean
  className?: string
  fullNames?: boolean
}) {
  const { t } = useTranslation()
  const id = useId()
  const { data, isLoading, isError, error } = useContractorOptions()
  const forbidden = isError && toApiError(error).status === 403
  const options = useMemo(() => data ?? [], [data])

  const choices = useMemo(() => {
    const counts = new Map<string, number>()
    const firstNameCounts = new Map<string, number>()
    for (const o of options) {
      counts.set(o.name, (counts.get(o.name) ?? 0) + 1)
      const first = contractorFirstName(o.name)
      firstNameCounts.set(first, (firstNameCounts.get(first) ?? 0) + 1)
    }
    return options.map((o) => ({
      value: o.id,
      label: optionLabel(
        shownName(o.name, fullNames, firstNameCounts),
        o.id,
        (counts.get(o.name) ?? 0) > 1,
      ),
    }))
  }, [options, fullNames])

  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <Label htmlFor={id} className="text-xs font-normal text-muted-foreground">
        {label}
      </Label>
      {forbidden ? (
        <p className="rounded-md border border-border bg-muted px-3 py-2 text-sm text-muted-foreground">
          {t("contractors.selectForbidden")}
        </p>
      ) : (
        <SearchSelect
          id={id}
          value={value}
          onChange={onChange}
          options={choices}
          placeholder={t("contractors.selectSearch")}
          clearable
          disabled={disabled}
          loading={isLoading}
          className="bg-card"
        />
      )}
      {options.length === OPTIONS_CAP && (
        <p className="text-xs text-muted-foreground">
          {t("contractors.optionsIncomplete")}
        </p>
      )}
    </div>
  )
}
