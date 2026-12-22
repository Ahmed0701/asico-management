import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react"
import { createPortal } from "react-dom"
import { useNavigate } from "react-router"
import { useTranslation } from "react-i18next"
import { CornerDownLeft, Search } from "lucide-react"
import { cn } from "../lib/cn"
import { Input } from "../ui/input"
import { NAV_ICONS } from "./navItems"
import { useVisibleNavGroups } from "./useVisibleNavGroups"

// Lower case, no Arabic diacritics or tatweel, and the forms of alef, yaa and taa marbuta made one, so a search finds a
// page however it is typed.
const normalize = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[ً-ٟـ]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .trim()

/** The search button of the header and the page search it opens (also with Ctrl+K or ⌘K, from anywhere). */
export default function CommandPalette({
  buttonClassName,
}: {
  buttonClassName?: string
}) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const isMac =
    typeof navigator !== "undefined" &&
    /Mac|iPhone|iPad/.test(navigator.platform)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setOpen((value) => !value)
      }
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [])

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t("header.searchPages")}
        aria-keyshortcuts="Control+K Meta+K"
        className={cn(
          "group inline-flex h-9 items-center gap-2 rounded-xl border border-border/70 bg-card/80 px-2.5 text-muted-foreground shadow-xs transition-all duration-200 hover:border-accent/30 hover:bg-card hover:text-foreground hover:shadow-sm md:w-56 md:px-3",
          buttonClassName,
        )}
      >
        <Search
          size={16}
          strokeWidth={1.9}
          className="shrink-0 transition-colors group-hover:text-accent"
          aria-hidden
        />
        <span className="hidden flex-1 truncate text-start text-xs md:inline">
          {t("header.searchPages")}
        </span>
        <kbd
          dir="ltr"
          className="hidden rounded-md border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] font-medium md:inline"
        >
          {isMac ? "⌘K" : "Ctrl K"}
        </kbd>
      </button>
      {open && <PaletteDialog onClose={() => setOpen(false)} />}
    </>
  )
}

function PaletteDialog({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const groups = useVisibleNavGroups()
  const [query, setQuery] = useState("")
  const [active, setActive] = useState(0)
  const listRef = useRef<HTMLDivElement>(null)

  // Every page the user may open, with its section, in the menu's order; the ones whose name (or section) holds the
  // search.
  const results = useMemo(() => {
    const wanted = normalize(query)
    return groups.flatMap((group) =>
      group.items
        .map((item) => ({
          item,
          label: t(`nav.${item.key}`),
          section: t(`nav.${group.key}`),
        }))
        .filter(
          ({ label, section }) =>
            !wanted ||
            normalize(label).includes(wanted) ||
            normalize(section).includes(wanted),
        ),
    )
  }, [groups, query, t])

  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  // The chosen row stays in sight while the arrows move it.
  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView?.({ block: "nearest" })
  }, [active])

  const go = (index: number) => {
    const found = results[index]
    if (!found) return
    onClose()
    navigate(found.item.to)
  }

  const onKeyDown = (event: ReactKeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault()
      onClose()
    } else if (event.key === "ArrowDown") {
      event.preventDefault()
      setActive((i) => (results.length ? (i + 1) % results.length : 0))
    } else if (event.key === "ArrowUp") {
      event.preventDefault()
      setActive((i) =>
        results.length ? (i - 1 + results.length) % results.length : 0,
      )
    } else if (event.key === "Enter") {
      event.preventDefault()
      go(active)
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-[12vh]"
      onKeyDown={onKeyDown}
    >
      <div
        className="absolute inset-0 animate-[fade-in_.15s] bg-black/45 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t("header.searchPages")}
        className="relative w-full max-w-lg animate-[pop-in_.2s_ease-out] overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-2xl"
      >
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-accent via-accent/40 to-transparent rtl:bg-gradient-to-l"
        />
        <div className="flex items-center gap-2 border-b border-border px-4">
          <Search
            size={18}
            strokeWidth={1.9}
            className="shrink-0 text-accent"
            aria-hidden
          />
          <Input
            autoFocus
            value={query}
            onChange={(event) => {
              setQuery(event.target.value)
              setActive(0)
            }}
            placeholder={t("header.searchPlaceholder")}
            aria-label={t("header.searchPlaceholder")}
            role="combobox"
            aria-expanded="true"
            aria-controls="command-palette-list"
            aria-activedescendant={
              results[active] ? `command-palette-${active}` : undefined
            }
            className="h-12 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0 dark:bg-transparent"
          />
          <kbd className="rounded-md border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            Esc
          </kbd>
        </div>
        <div
          ref={listRef}
          id="command-palette-list"
          role="listbox"
          aria-label={t("header.searchPages")}
          className="max-h-[50vh] overflow-y-auto p-2"
        >
          {results.length === 0 ? (
            <p className="px-3 py-10 text-center text-sm text-muted-foreground">
              {t("header.searchEmpty")}
            </p>
          ) : (
            results.map(({ item, label, section }, index) => {
              const PageIcon = NAV_ICONS[item.key]
              const selected = index === active
              return (
                <div
                  key={item.key}
                  id={`command-palette-${index}`}
                  data-index={index}
                  role="option"
                  aria-selected={selected}
                  onMouseMove={() => setActive(index)}
                  onClick={() => go(index)}
                  className={cn(
                    "flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 transition-colors",
                    selected
                      ? "bg-accent/10 text-foreground"
                      : "text-foreground/85",
                  )}
                >
                  <span
                    className={cn(
                      "grid size-8 shrink-0 place-items-center rounded-lg transition-all duration-200",
                      selected
                        ? "scale-105 bg-accent text-accent-foreground shadow-sm shadow-accent/30"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {PageIcon && (
                      <PageIcon size={16} strokeWidth={1.9} aria-hidden />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">
                      {label}
                    </span>
                    <span className="block truncate text-[11px] text-muted-foreground">
                      {section}
                    </span>
                  </span>
                  {selected && (
                    <CornerDownLeft
                      size={14}
                      className="shrink-0 text-accent rtl:-scale-x-100"
                      aria-hidden
                    />
                  )}
                </div>
              )
            })
          )}
        </div>
        <div className="flex items-center gap-4 border-t border-border bg-muted/40 px-4 py-2 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <kbd className="rounded border border-border bg-card px-1 font-mono">
              ↑
            </kbd>
            <kbd className="rounded border border-border bg-card px-1 font-mono">
              ↓
            </kbd>
            {t("header.searchMove")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <kbd className="rounded border border-border bg-card px-1 font-mono">
              Enter
            </kbd>
            {t("header.searchOpen")}
          </span>
        </div>
      </div>
    </div>,
    document.body,
  )
}
