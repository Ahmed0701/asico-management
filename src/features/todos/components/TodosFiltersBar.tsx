import { useTranslation } from "react-i18next"
import VillaOptionSelect from "@/features/open-works/components/VillaOptionSelect"
import { FilterSelect } from "@/shared/ui/filter-select"
import { TODO_PRIORITIES, type TodosListParams } from "../api"

type Props = {
  params: TodosListParams
  setParam: (key: string, value: string | undefined) => void
}

/** The to-do filters: villa, priority, and (on the open list) only the overdue ones. */
export default function TodosFiltersBar({ params, setParam }: Props) {
  const { t } = useTranslation()
  return (
    <div className="list-toolbar-filters grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <VillaOptionSelect
        label={t("listToolbar.villaFilter")}
        value={params.villaId ?? ""}
        onChange={(v) => setParam("villaId", v || undefined)}
      />
      <FilterSelect
        label={t("todos.colPriority")}
        value={params.priority ?? ""}
        onChange={(v) => setParam("priority", v || undefined)}
        options={TODO_PRIORITIES.map((p) => ({
          value: p,
          label: t(`todos.priority.${p}`),
        }))}
      />
      {!params.done && (
        <FilterSelect
          label={t("todos.overdue")}
          value={params.overdue ? "true" : ""}
          onChange={(v) => setParam("overdue", v || undefined)}
          options={[{ value: "true", label: t("todos.overdueOnly") }]}
        />
      )}
    </div>
  )
}
