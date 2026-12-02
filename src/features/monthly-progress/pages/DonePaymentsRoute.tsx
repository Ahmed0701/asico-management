import RequirePermission from "@/features/auth/components/RequirePermission"
import DonePaymentsPage from "./DonePaymentsPage"

/** The payments made, month by month and by contractor: payments:read, never a user linked to an electrical engineer. */
export default function DonePaymentsRoute() {
  return (
    <RequirePermission permission="payments:read" notForEngineer>
      <DonePaymentsPage />
    </RequirePermission>
  )
}
