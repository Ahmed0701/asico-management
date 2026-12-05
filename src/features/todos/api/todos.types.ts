import type { PaginatedMeta } from "@/shared/api/types"

export const TODO_PRIORITIES = ["LOW", "MEDIUM", "HIGH"] as const
export type TodoPriority = typeof TODO_PRIORITIES[number]

export const TODO_SORT_FIELDS = [
  "createdAt",
  "dueDate",
  "priority",
  "text",
  "doneAt",
] as const
export type TodoSortField = typeof TODO_SORT_FIELDS[number]

export type TodoVilla = {
  id: string
  villaNumber: string
  location: string
}

export type TodoCreator = {
  id: string
  name: string
}

/** A to-do of the team, about one villa or none. */
export type Todo = {
  id: string
  /** The to-do itself. */
  text: string
  /** Null: a general to-do, about no villa. */
  villa: TodoVilla | null
  /** YYYY-MM-DD */
  dueDate: string | null
  priority: TodoPriority
  done: boolean
  /** When it was checked as done; null while it is open. */
  doneAt: string | null
  /** Not done, and its due day has passed. */
  overdue: boolean
  createdBy: TodoCreator | null
  version: number
  createdAt: string
  updatedAt: string
}

export type TodosListParams = {
  page: number
  limit: number
  search?: string
  /** "dueDate", "priority:desc"...; the list's own order when absent. */
  sort?: string
  villaId?: string
  priority?: TodoPriority
  /** true: only the open ones past their due day. */
  overdue?: boolean
  /** true: the Done To-dos list; false: the open list. */
  done: boolean
}

export type TodosListResponse = {
  data: Todo[]
  meta: PaginatedMeta
}

export type TodoInput = {
  text: string
  villaId: string | null
  dueDate: string | null
  priority: TodoPriority
}

export type TodoUpdate = Partial<TodoInput> & {
  done?: boolean
}
