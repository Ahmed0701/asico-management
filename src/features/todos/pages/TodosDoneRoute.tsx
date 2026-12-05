import RequirePermission from "@/features/auth/components/RequirePermission"
import TodosListPage from "./TodosListPage"

/** The to-dos someone checked as done. */
export default function TodosDoneRoute() {
  return (
    <RequirePermission permission="todos:read" notForEngineer>
      <TodosListPage done />
    </RequirePermission>
  )
}
