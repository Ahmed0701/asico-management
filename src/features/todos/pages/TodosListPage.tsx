import { useState } from "react"
import { useNavigate, useSearchParams } from "react-router"
import { useTranslation } from "react-i18next"
import { usePermissions } from "@/features/auth/api"
import VillasListFooter from "@/features/villas/components/VillasListFooter"
import { toApiError } from "@/shared/api/errors"
import { useDebouncedSearchParam } from "@/shared/hooks/useDebouncedSearchParam"
import { normalizeSearchInput } from "@/shared/lib/phone/phoneNormalize"
import { toast } from "@/shared/lib/toast"
import ListToolbar, {
  clearedListParams,
  countActive,
} from "@/shared/list/ListToolbar"
import Button from "@/shared/ui/Button"
import { ConfirmModal } from "@/shared/ui/Modal"
import PageHeader from "@/shared/ui/PageHeader"
import {
  useDeleteTodoMutation,
  useTodosListParams,
  useTodosListQuery,
  useUpdateTodoMutation,
  type Todo,
} from "../api"
import TodoFormModal from "../components/TodoFormModal"
import TodosFiltersBar from "../components/TodosFiltersBar"
import TodosTable from "../components/TodosTable"
import TodoViewModal from "../components/TodoViewModal"

/**
 * The team's to-dos: the open ones (`done` false) or the done ones. Checking "Done" moves a to-do to the Done To-dos page;
 * unchecking it there moves it back.
 */
export default function TodosListPage({ done }: { done: boolean }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [toolbarParams, setToolbarParams] = useSearchParams()
  const { can } = usePermissions()
  const canCreate = can("todos:create")
  const canUpdate = can("todos:update")
  const canDelete = can("todos:delete")
  const { params, setParam, setPage, setLimit } = useTodosListParams(done)
  const { data, isLoading, isError, error, refetch } = useTodosListQuery(params)
  const { searchDraft, setSearchDraft } = useDebouncedSearchParam(
    params.search,
    setParam,
    normalizeSearchInput,
  )
  const update = useUpdateTodoMutation()
  const remove = useDeleteTodoMutation()
  const [busyId, setBusyId] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Todo | undefined>()
  const [deleting, setDeleting] = useState<Todo | null>(null)
  const [viewing, setViewing] = useState<Todo | null>(null)

  const toggleDone = async (row: Todo, next: boolean) => {
    setBusyId(row.id)
    try {
      await update.mutateAsync({
        id: row.id,
        input: { done: next },
        write: { ifMatch: row.version },
      })
      toast.success(t(next ? "todos.movedToDone" : "todos.movedBack"))
    } catch (err) {
      toast.error(toApiError(err).message)
      void refetch()
    } finally {
      setBusyId(null)
    }
  }

  const confirmDelete = async () => {
    if (!deleting) return
    try {
      await remove.mutateAsync({ id: deleting.id, version: deleting.version })
      toast.success(t("todos.deleted"))
    } catch (err) {
      toast.error(toApiError(err).message)
      void refetch()
    } finally {
      setDeleting(null)
    }
  }

  const rows = data?.data ?? []
  const meta = data?.meta
  const apiError = isError ? toApiError(error) : null

  return (
    <>
      <PageHeader
        title={t(done ? "todos.doneTitle" : "todos.title")}
        subtitle={t(done ? "todos.doneSubtitle" : "todos.subtitle")}
        actions={
          <div className="flex flex-wrap gap-2">
            {done ? (
              <Button
                type="button"
                size="sm"
                icon="inbox"
                onClick={() => navigate("/todos")}
              >
                {t("todos.title")}
              </Button>
            ) : (
              <>
                <Button
                  type="button"
                  size="sm"
                  icon="check"
                  onClick={() => navigate("/todos/done")}
                >
                  {t("todos.doneTitle")}
                </Button>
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
                    {t("todos.add")}
                  </Button>
                )}
              </>
            )}
          </div>
        }
      />
      <ListToolbar
        search={{
          value: searchDraft,
          onChange: setSearchDraft,
          placeholder: t("todos.searchPlaceholder"),
        }}
        count={meta?.total}
        activeCount={countActive(
          params.villaId,
          params.priority,
          params.overdue,
        )}
        onClear={() => setToolbarParams(clearedListParams(toolbarParams))}
        filters={<TodosFiltersBar params={params} setParam={setParam} />}
      />
      {apiError && (
        <p
          role="alert"
          className="mb-3 rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger"
        >
          {apiError.message}
        </p>
      )}
      <TodosTable
        rows={rows}
        isLoading={isLoading}
        done={done}
        sort={params.sort}
        onSort={(next) => setParam("sort", next)}
        canUpdate={canUpdate}
        canDelete={canDelete}
        busyId={busyId}
        onToggleDone={(row, next) => void toggleDone(row, next)}
        onView={setViewing}
        onEdit={(row) => {
          setEditing(row)
          setFormOpen(true)
        }}
        onDelete={setDeleting}
      />
      {meta && (
        <VillasListFooter
          meta={meta}
          onPageChange={setPage}
          onPageSizeChange={setLimit}
          onGoLastPage={() => setPage(meta.totalPages)}
        />
      )}
      <TodoViewModal todo={viewing} onClose={() => setViewing(null)} />
      <TodoFormModal
        open={formOpen}
        item={editing}
        onClose={() => setFormOpen(false)}
      />
      <ConfirmModal
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title={t("todos.deleteTitle")}
        message={t("todos.deleteBody")}
        confirmLabel={t("common.delete")}
        confirmPending={remove.isPending}
      />
    </>
  )
}
