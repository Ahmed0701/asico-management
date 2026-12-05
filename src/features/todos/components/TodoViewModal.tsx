import { useTranslation } from "react-i18next"
import { formatDateTime } from "@/shared/lib/format"
import { formatCalendarDateUtc } from "@/shared/lib/formatCalendarDateUtc"
import Button from "@/shared/ui/Button"
import Modal from "@/shared/ui/Modal"
import type { Todo } from "../api"

type Props = {
  todo: Todo | null
  onClose: () => void
}

/** The whole text of a to-do, with its villa, due date and priority, in a dialog. */
export default function TodoViewModal({ todo, onClose }: Props) {
  const { t } = useTranslation()
  if (!todo) return null
  return (
    <Modal
      open
      onClose={onClose}
      title={t("todos.viewTitle")}
      footer={
        <Button type="button" onClick={onClose}>
          {t("common.close")}
        </Button>
      }
    >
      <dl className="mb-4 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-[auto_1fr]">
        <dt className="text-muted-foreground">{t("todos.colVilla")}</dt>
        <dd dir="auto">
          {todo.villa
            ? `${todo.villa.villaNumber}, ${todo.villa.location}`
            : t("todos.general")}
        </dd>
        <dt className="text-muted-foreground">{t("todos.colDueDate")}</dt>
        <dd className="tabular-nums">
          {todo.dueDate
            ? formatCalendarDateUtc(`${todo.dueDate}T00:00:00.000Z`)
            : "-"}
        </dd>
        <dt className="text-muted-foreground">{t("todos.colPriority")}</dt>
        <dd>{t(`todos.priority.${todo.priority}`)}</dd>
        <dt className="text-muted-foreground">{t("todos.colAddedAt")}</dt>
        <dd className="tabular-nums">{formatDateTime(todo.createdAt)}</dd>
      </dl>
      <p
        className="max-h-[60vh] overflow-y-auto whitespace-pre-wrap rounded-lg border border-border bg-muted/40 p-3 text-sm leading-relaxed"
        dir="auto"
      >
        {todo.text}
      </p>
    </Modal>
  )
}
