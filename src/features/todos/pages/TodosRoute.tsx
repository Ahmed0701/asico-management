import RequirePermission from "@/features/auth/components/RequirePermission"
import TodosListPage from "./TodosListPage"

/** The to-dos still open. Never for a user linked to an electrical engineer. */
export default function TodosRoute() {
  return (
    <RequirePermission permission="todos:read" notForEngineer>
      <TodosListPage done={false} />
    </RequirePermission>
  )
}
