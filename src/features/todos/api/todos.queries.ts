import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query"
import { useMemo } from "react"
import { useSearchParams } from "react-router"
import { parseListParams, setListParam } from "@/shared/query/listParams"
import type { WriteRequest } from "@/shared/api/write-safety"
import { SIDEBAR_COUNT_KEY } from "@/shared/layout/sidebarCountKey"
import * as api from "./todos.api"
import {
  TODO_PRIORITIES,
  TODO_SORT_FIELDS,
  type TodoInput,
  type TodoPriority,
  type TodosListParams,
  type TodoUpdate,
} from "./todos.types"

export const todosKeys = {
  all: ["todos"] as const,
  list: (params: TodosListParams) =>
    [...todosKeys.all, "list", params] as const,
}

// Both lists (open and done) and the sidebar's count change with any write.
function invalidateTodos(qc: QueryClient): void {
  void qc.invalidateQueries({ queryKey: todosKeys.all })
  void qc.invalidateQueries({ queryKey: SIDEBAR_COUNT_KEY })
}

const SORT = new RegExp(`^(${TODO_SORT_FIELDS.join("|")})(:(asc|desc))?$`)

/** The list's params from the URL: page, page size, search, sort and filters. `done` picks the list. */
export function todosListParamsFromSearch(
  searchParams: URLSearchParams,
  done: boolean,
): TodosListParams {
  const base = parseListParams(searchParams, { limit: 20 })
  const sort = searchParams.get("sort") ?? ""
  const priority = searchParams.get("priority") ?? ""
  return {
    page: base.page,
    limit: base.limit,
    search: base.search || undefined,
    sort: SORT.test(sort) ? sort : undefined,
    villaId: searchParams.get("villaId")?.trim() || undefined,
    priority: TODO_PRIORITIES.includes(priority as TodoPriority)
      ? priority as TodoPriority
      : undefined,
    overdue: !done && searchParams.get("overdue") === "true" ? true : undefined,
    done,
  }
}

export function useTodosListParams(done: boolean) {
  const [searchParams, setSearchParams] = useSearchParams()
  const params = useMemo(
    () => todosListParamsFromSearch(searchParams, done),
    [searchParams, done],
  )
  const setParam = (key: string, value: string | undefined) =>
    setSearchParams(setListParam(searchParams, key, value))
  const setPage = (page: number) =>
    setSearchParams(setListParam(searchParams, "page", page))
  const setLimit = (limit: number) =>
    setSearchParams(setListParam(searchParams, "limit", limit))
  return { params, setParam, setPage, setLimit }
}

export function useTodosListQuery(params: TodosListParams) {
  return useQuery({
    queryKey: todosKeys.list(params),
    queryFn: ({ signal }) => api.listTodos(params, signal),
    placeholderData: keepPreviousData,
    retry: 1,
  })
}

/** One villa's open to-dos (up to 100), without reading the page URL; nothing is fetched until a villa is given. */
export function useVillaTodosQuery(villaId: string | undefined) {
  const params: TodosListParams = { page: 1, limit: 100, villaId, done: false }
  return useQuery({
    queryKey: todosKeys.list(params),
    queryFn: ({ signal }) => api.listTodos(params, signal),
    enabled: !!villaId,
    retry: 1,
  })
}

type CreateArgs = {
  input: TodoInput
  write: WriteRequest
}

export function useCreateTodoMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ input, write }: CreateArgs) => api.createTodo(input, write),
    onSuccess: () => invalidateTodos(qc),
  })
}

type UpdateArgs = {
  id: string
  input: TodoUpdate
  write: WriteRequest
}

export function useUpdateTodoMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input, write }: UpdateArgs) =>
      api.updateTodo(id, input, write),
    onSuccess: () => invalidateTodos(qc),
  })
}

type DeleteArgs = {
  id: string
  version: number
}

export function useDeleteTodoMutation() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, version }: DeleteArgs) =>
      api.deleteTodo(id, { ifMatch: version }),
    onSuccess: () => invalidateTodos(qc),
  })
}
