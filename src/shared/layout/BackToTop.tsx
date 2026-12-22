import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { ArrowUp } from "lucide-react"
import { cn } from "../lib/cn"

// How far down the page has to be scrolled before the button shows.
const SHOW_BELOW_PX = 600

/** A round button in the corner that takes a long page back to its top. */
export default function BackToTop() {
  const { t } = useTranslation()
  const [shown, setShown] = useState(false)

  useEffect(() => {
    const onScroll = () => setShown(window.scrollY > SHOW_BELOW_PX)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  const reduceMotion =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches

  return (
    <button
      type="button"
      aria-label={t("common.backToTop")}
      title={t("common.backToTop")}
      tabIndex={shown ? 0 : -1}
      aria-hidden={!shown}
      onClick={() =>
        window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" })
      }
      className={cn(
        "fixed bottom-6 end-6 z-30 grid size-11 place-items-center rounded-full bg-accent text-accent-foreground shadow-lg shadow-accent/30 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-accent/40",
        shown
          ? "translate-y-0 opacity-100"
          : "pointer-events-none translate-y-4 opacity-0",
      )}
    >
      <ArrowUp size={18} strokeWidth={2.2} aria-hidden />
    </button>
  )
}
