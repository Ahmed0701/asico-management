import { useTranslation } from "react-i18next"
import { VillaCell } from "@/shared/list/cells"
import SortableHead from "@/shared/list/SortableHead"
import { formatDateTime } from "@/shared/lib/format"
import { formatCalendarDateUtc } from "@/shared/lib/formatCalendarDateUtc"
import { Badge } from "@/shared/ui/Badge"
import Button, { IconButton } from "@/shared/ui/Button"
import { Checkbox } from "@/shared/ui/checkbox"
import { TableBodySkeleton } from "@/shared/ui/loading-skeletons"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table"
import type { Todo } from "../api"
import TodoPriorityBadge from "./TodoPriorityBadge"

const day = (value: string) => formatCalendarDateUtc(`${value}T00:00:00.000Z`)

type Props = {
  rows: Todo[]
  isLoading: boolean
  done: boolean
  sort: string | undefined
  onSort: (next: string | undefined) => void
  canUpdate: boolean
  canDelete: boolean
  busyId: string | null
  onToggleDone: (row: Todo, next: boolean) => void
  onView: (row: Todo) => void
  onEdit: (row: Todo) => void
  onDelete: (row: Todo) => void
}

/**
 * The to-dos: the villa first, then the to-do itself (a button that opens the whole text), and the Done checkbox last.
 * The open list, or the done one (`done`).
 */
export default function TodosTable({
  rows,
  isLoading,
  done,
  sort,
  onSort,
  canUpdate,
  canDelete,
  busyId,
  onToggleDone,
  onView,
  onEdit,
  onDelete,
}: Props) {
  const { t } = useTranslation()
  const showActions = canUpdate || canDelete
  const columnCount = 7 + (showActions ? 1 : 0)

  return (
    <div className="list-surface overflow-x-auto">
      <Table className="min-w-200">
        <TableHeader>
          <TableRow className="list-head-row">
            <TableHead className="px-4 py-2.5">{t("todos.colVilla")}</TableHead>
            <SortableHead
              label={t("todos.colText")}
              field="text"
              sort={sort}
              onSort={onSort}
            />
            <SortableHead
              label={t("todos.colPriority")}
              field="priority"
              sort={sort}
              onSort={onSort}
            />
            <SortableHead
              label={t("todos.colDueDate")}
              field="dueDate"
              sort={sort}
              onSort={onSort}
            />
            {done ? (
              <SortableHead
                label={t("todos.colDoneAt")}
                field="doneAt"
                sort={sort}
                onSort={onSort}
              />
            ) : (
              <SortableHead
                label={t("todos.colAddedAt")}
                field="createdAt"
                sort={sort}
                onSort={onSort}
              />
            )}
            <TableHead className="px-4 py-2.5">
              {t("todos.colAddedBy")}
            </TableHead>
            {showActions && (
              <TableHead className="px-4 py-2.5">
                <span className="sr-only">{t("common.actions")}</span>
              </TableHead>
            )}
            <TableHead className="w-12 px-4 py-2.5">
              {t("todos.colDone")}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading && rows.length === 0 ? (
            <TableBodySkeleton columns={columnCount} rows={8} />
          ) : rows.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={columnCount}
                className="px-4 py-10 text-center text-sm text-muted-foreground"
              >
                {t(done ? "todos.doneEmpty" : "todos.empty")}
              </TableCell>
            </TableRow>
          ) : (
            rows.map((row) => (
              <TableRow
                key={row.id}
                tone={row.done ? "success" : row.overdue ? "danger" : undefined}
              >
                <TableCell className="px-4 py-3" dir="auto">
                  {row.villa ? (
                    <VillaCell
                      id={row.villa.id}
                      villaNumber={row.villa.villaNumber}
                      sub={row.villa.location}
                    />
                  ) : (
                    <span className="text-sm text-muted-foreground">
                      {t("todos.general")}
                    </span>
                  )}
                </TableCell>
                <TableCell className="max-w-xs px-4 py-3">
                  <Button
                    type="button"
                    size="sm"
                    icon="eye"
                    className="max-w-full"
                    title={t("todos.viewText")}
                    aria-label={t("todos.viewTextOf", { name: row.text })}
                    onClick={() => onView(row)}
                  >
                    <span
                      className={
                        row.done
                          ? "min-w-0 truncate line-through"
                          : "min-w-0 truncate"
                      }
                      dir="auto"
                    >
                      {row.text}
                    </span>
                  </Button>
                </TableCell>
                <TableCell className="px-4 py-3">
                  <TodoPriorityBadge priority={row.priority} />
                </TableCell>
                <TableCell className="px-4 py-3 text-sm tabular-nums">
                  {row.dueDate ? (
                    <div className="flex flex-col items-start gap-1">
                      <span
                        className={
                          row.overdue ? "font-medium text-danger" : undefined
                        }
                      >
                        {day(row.dueDate)}
                      </span>
                      {row.overdue && (
                        <Badge tone="danger">{t("todos.overdue")}</Badge>
                      )}
                    </div>
                  ) : (
                    "-"
                  )}
                </TableCell>
                <TableCell className="px-4 py-3 text-sm tabular-nums text-muted-foreground">
                  {done
                    ? row.doneAt
                      ? formatDateTime(row.doneAt)
                      : "-"
                    : formatDateTime(row.createdAt)}
                </TableCell>
                <TableCell className="px-4 py-3 text-sm" dir="auto">
                  {row.createdBy?.name ?? "-"}
                </TableCell>
                {showActions && (
                  <TableCell className="px-4 py-3">
                    <div className="row-actions flex justify-end gap-1">
                      {canUpdate && (
                        <IconButton
                          icon="edit"
                          label={t("common.edit")}
                          onClick={() => onEdit(row)}
                        />
                      )}
                      {canDelete && (
                        <IconButton
                          icon="trash"
                          label={t("common.delete")}
                          variant="danger"
                          onClick={() => onDelete(row)}
                        />
                      )}
                    </div>
                  </TableCell>
                )}
                <TableCell className="px-4 py-3">
                  <Checkbox
                    checked={row.done}
                    disabled={!canUpdate || busyId === row.id}
                    aria-label={t("todos.markDone", { name: row.text })}
                    onCheckedChange={(checked) =>
                      onToggleDone(row, checked === true)
                    }
                  />
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  )
}
