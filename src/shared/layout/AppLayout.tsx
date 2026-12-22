import { useEffect } from "react"
import { Outlet, ScrollRestoration, useLocation } from "react-router"
import SessionExpiredRedirect from "@/features/auth/components/SessionExpiredRedirect"
import BackToTop from "./BackToTop"
import Header from "./Header"
import Sidebar from "./Sidebar"
import TopLoadingBar from "./TopLoadingBar"
import { cn } from "../lib/cn"
import { useUiStore } from "../lib/store"

// A card that is a link follows the pointer with a soft light: the pointer's place in it, for its CSS (index.css).
function useCardSpotlight() {
  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const card = (event.target as Element | null)?.closest?.<HTMLElement>(
        "a > [data-slot='card']",
      )
      if (!card) return
      const box = card.getBoundingClientRect()
      card.style.setProperty("--spot-x", `${event.clientX - box.left}px`)
      card.style.setProperty("--spot-y", `${event.clientY - box.top}px`)
    }
    document.addEventListener("pointermove", onMove, { passive: true })
    return () => document.removeEventListener("pointermove", onMove)
  }, [])
}

export default function AppLayout() {
  // The menu is pinned to the whole height of the screen (it never stops short when a page runs long); the page keeps
  // its width free beside it.
  const collapsed = useUiStore((s) => s.sidebarCollapsed)
  const { pathname } = useLocation()
  useCardSpotlight()
  return (
    <div className="flex min-h-screen">
      <TopLoadingBar />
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
          {/* A new page comes in with a short rise (its key restarts it on each page). */}
          <div key={pathname} className="page-enter">
            <Outlet />
          </div>
        </main>
      </div>
      <BackToTop />
      <ScrollRestoration />
    </div>
  )
}
