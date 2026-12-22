import { useEffect, useRef, useState, type ReactNode } from "react"

const DURATION_MS = 700

// A whole number as the page writes it ("1,240"), or null when the text is something else ("12.5%", "KD 300").
function countOf(value: ReactNode): number | null {
  if (typeof value === "number") return Number.isInteger(value) ? value : null
  if (typeof value !== "string" || !/^\d{1,3}(,\d{3})*$|^\d+$/.test(value))
    return null
  return Number(value.replace(/,/g, ""))
}

const canAnimate = (): boolean =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  typeof window.requestAnimationFrame === "function" &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches

/**
 * A count that runs up from zero to its value when it first shows, and from the old value to the new one when it changes.
 * Anything that is not a plain whole number is shown as it is; so is everything for someone who asks for less motion.
 */
export default function CountUp({ value }: { value: ReactNode }) {
  const target = countOf(value)
  const [shown, setShown] = useState<number | null>(() =>
    target !== null && canAnimate() ? 0 : target,
  )
  // The number on screen now: a change runs on from it.
  const last = useRef(shown ?? 0)

  useEffect(() => {
    if (target === null) return
    if (!canAnimate()) {
      last.current = target
      setShown(target)
      return
    }
    const from = last.current
    const start = performance.now()
    let frame = 0
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / DURATION_MS)
      // Fast at first, then easing into the value.
      const eased = 1 - Math.pow(1 - t, 3)
      const next = Math.round(from + (target - from) * eased)
      last.current = next
      setShown(next)
      if (t < 1) frame = window.requestAnimationFrame(step)
    }
    frame = window.requestAnimationFrame(step)
    return () => window.cancelAnimationFrame(frame)
  }, [target])

  if (target === null || shown === null) return <>{value}</>
  return <>{shown.toLocaleString("en-US")}</>
}
