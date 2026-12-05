import { api, unwrap } from "@/shared/api/client"
import type { ApiSuccess } from "@/shared/api/types"
import {
  buildWriteHeaders,
  executeWrite,
  type WriteRequest,
} from "@/shared/api/write-safety"
import type {
  Todo,
  TodoInput,
  TodosListParams,
  TodosListResponse,
  TodoUpdate,
} from "./todos.types"

export function buildTodosQueryParams(
  params: TodosListParams,
): Record<string, string | number> {
  const out: Record<string, string | number> = {
    page: params.page,
    limit: params.limit,
    done: params.done ? "true" : "false",
  }
  if (params.search) out.search = params.search
  if (params.villaId) out.villaId = params.villaId
  if (params.priority) out.priority = params.priority
  if (params.overdue) out.overdue = "true"
  // The open list shows the soonest due first (the server's own order); the done list the most recently done first.
  if (params.sort) out.sort = params.sort
  else if (params.done) out.sort = "doneAt:desc"
  return out
}

export async function listTodos(
  params: TodosListParams,
  signal?: AbortSignal,
): Promise<TodosListResponse> {
  const res = await api.get<TodosListResponse>("/todos", {
    params: buildTodosQueryParams(params),
    signal,
  })
  return { data: res.data.data, meta: res.data.meta }
}

export async function createTodo(
  input: TodoInput,
  write: WriteRequest,
): Promise<Todo> {
  return executeWrite(write, () =>
    unwrap(
      api.post<ApiSuccess<Todo>>("/todos", input, {
        headers: buildWriteHeaders(write),
      }),
    ),
  )
}

export async function updateTodo(
  id: string,
  input: TodoUpdate,
  write: WriteRequest,
): Promise<Todo> {
  return executeWrite(write, () =>
    unwrap(
      api.patch<ApiSuccess<Todo>>(`/todos/${id}`, input, {
        headers: buildWriteHeaders(write),
      }),
    ),
  )
}

export async function deleteTodo(
  id: string,
  write: Pick<WriteRequest, "ifMatch">,
): Promise<void> {
  await executeWrite({ ...write }, () =>
    api.delete(`/todos/${id}`, {
      headers: buildWriteHeaders(write),
    }),
  )
}
