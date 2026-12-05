import { useState } from "react"
import { Link } from "react-router"
import { useTranslation } from "react-i18next"
import { SquareCheckBig } from "lucide-react"
import { toApiError } from "@/shared/api/errors"
import { formatCalendarDateUtc } from "@/shared/lib/formatCalendarDateUtc"
import { toast } from "@/shared/lib/toast"
import { Badge } from "@/shared/ui/Badge"
import Button, { IconButton } from "@/shared/ui/Button"
import { Checkbox } from "@/shared/ui/checkbox"
import CollapsibleCard from "@/shared/ui/CollapsibleCard"
import { FormFieldsSkeleton } from "@/shared/ui/loading-skeletons"
import { useUpdateTodoMutation, useVillaTodosQuery, type Todo } from "../api"
import TodoFormModal from "./TodoFormModal"
import TodoPriorityBadge from "./TodoPriorityBadge"
import TodoViewModal from "./TodoViewModal"

type Props = {
  villaId: string
  canCreate: boolean
  canUpdate: boolean
}

/**
 * The villa's open to-dos on the villa page, soonest due first: check one as done, open its whole text, edit it, or add a new
 * one with this villa already picked. The whole list is on the To-dos page.
 */
export default function VillaTodosCard({
  villaId,
  canCreate,
  canUpdate,
}: Props) {
  const { t } = useTranslation()
  const query = useVillaTodosQuery(villaId)
  const update = useUpdateTodoMutation()
  const [busyId, setBusyId] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Todo | undefined>()
  const [viewing, setViewing] = useState<Todo | null>(null)
  const todos = query.data?.data ?? []
  const overdue = todos.filter((todo) => todo.overdue).length

  const markDone = async (todo: Todo) => {
    setBusyId(todo.id)
    try {
      await update.mutateAsync({
        id: todo.id,
        input: { done: true },
        write: { ifMatch: todo.version },
      })
      toast.success(t("todos.movedToDone"))
    } catch (err) {
      toast.error(toApiError(err).message)
      void query.refetch()
    } finally {
      setBusyId(null)
    }
  }

  return (
    <CollapsibleCard
      title={t("todos.villa.title")}
      icon={SquareCheckBig}
      defaultOpen
      badges={
        query.data && (
          <>
            <Badge tone={todos.length > 0 ? "info" : "neutral"}>
              {t("todos.villa.openCount", { count: todos.length })}
            </Badge>
            {overdue > 0 && (
              <Badge tone="danger">
                {t("todos.villa.overdueCount", { count: overdue })}
              </Badge>
            )}
          </>
        )
      }
    >
      <div className="grid gap-3">
        {query.isError ? (
          <p role="alert" className="text-sm text-danger">
            {toApiError(query.error).message}
          </p>
        ) : query.isLoading ? (
          <FormFieldsSkeleton fields={2} />
        ) : todos.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t("todos.villa.empty")}
          </p>
        ) : (
          <ul className="grid gap-2">
            {todos.map((todo) => (
              <li
                key={todo.id}
                className={
                  todo.overdue
                    ? "flex items-center gap-3 rounded-lg border border-danger/40 bg-danger-soft/40 px-3 py-2"
                    : "flex items-center gap-3 rounded-lg border border-border bg-muted/20 px-3 py-2"
                }
              >
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  icon="eye"
                  className="min-w-0 flex-1 justify-start"
                  title={t("todos.viewText")}
                  aria-label={t("todos.viewTextOf", { name: todo.text })}
                  onClick={() => setViewing(todo)}
                >
                  <span className="min-w-0 truncate" dir="auto">
                    {todo.text}
                  </span>
                </Button>
                <TodoPriorityBadge priority={todo.priority} />
                {todo.dueDate && (
                  <span
                    className={
                      todo.overdue
                        ? "shrink-0 text-xs font-medium tabular-nums text-danger"
                        : "shrink-0 text-xs tabular-nums text-muted-foreground"
                    }
                  >
                    {formatCalendarDateUtc(`${todo.dueDate}T00:00:00.000Z`)}
                  </span>
                )}
                {canUpdate && (
                  <IconButton
                    icon="edit"
                    label={t("common.edit")}
                    onClick={() => {
                      setEditing(todo)
                      setFormOpen(true)
                    }}
                  />
                )}
                <Checkbox
                  checked={false}
                  disabled={!canUpdate || busyId === todo.id}
                  aria-label={t("todos.markDone", { name: todo.text })}
                  onCheckedChange={(checked) => {
                    if (checked === true) void markDone(todo)
                  }}
                />
              </li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap items-center gap-3">
          {canCreate && (
            <Button
              type="button"
              size="sm"
              variant="primary"
              icon="plus"
              onClick={() => {
                setEditing(undefined)
                setFormOpen(true)
              }}
            >
              {t("todos.villa.add")}
            </Button>
          )}
          <Link
            to={`/todos?villaId=${encodeURIComponent(villaId)}`}
            className="text-sm text-accent hover:underline"
          >
            {t("todos.villa.openAll")}
          </Link>
        </div>
      </div>
      <TodoViewModal todo={viewing} onClose={() => setViewing(null)} />
      <TodoFormModal
        open={formOpen}
        item={editing}
        defaultVillaId={villaId}
        onClose={() => setFormOpen(false)}
      />
    </CollapsibleCard>
  )
}
