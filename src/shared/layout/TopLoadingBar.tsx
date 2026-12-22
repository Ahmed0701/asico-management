import { useEffect, useState } from "react"
import { useIsFetching, useIsMutating } from "@tanstack/react-query"

// Under this long a load shows no bar, so a quick one does not flash.
const SHOW_AFTER_MS = 180

/** A thin bar of the accent along the top of the screen while anything loads or saves. */
export default function TopLoadingBar() {
  const busy = useIsFetching() + useIsMutating() > 0
  const [shown, setShown] = useState(false)

  useEffect(() => {
    if (!busy) {
      setShown(false)
      return
    }
    const timer = window.setTimeout(() => setShown(true), SHOW_AFTER_MS)
    return () => window.clearTimeout(timer)
  }, [busy])

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5 overflow-hidden transition-opacity duration-300"
      style={{ opacity: shown ? 1 : 0 }}
    >
      <div className="top-loading-bar h-full w-1/3 rounded-full bg-gradient-to-r from-transparent via-accent to-transparent" />
    </div>
  )
}
