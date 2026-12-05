import { Outlet, ScrollRestoration } from "react-router"
import SessionExpiredRedirect from "@/features/auth/components/SessionExpiredRedirect"
import Header from "./Header"
import Sidebar from "./Sidebar"
import { cn } from "../lib/cn"
import { useUiStore } from "../lib/store"

export default function AppLayout() {
  // The menu is pinned to the whole height of the screen (it never stops short when a page runs long); the page keeps
  // its width free beside it.
  const collapsed = useUiStore((s) => s.sidebarCollapsed)
  return (
    <div className="flex min-h-screen">
      <SessionExpiredRedirect />
      <Sidebar />
      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col transition-[padding] duration-200",
          collapsed ? "lg:ps-[76px]" : "lg:ps-64",
        )}
      >
        <Header />
        <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 lg:px-8">
          <Outlet />
        </main>
      </div>
      <ScrollRestoration />
    </div>
  )
}
