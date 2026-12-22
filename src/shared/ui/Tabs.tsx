import { cn } from "../lib/cn"

export default function Tabs<T extends string>({
  tabs,
  value,
  onChange,
}: {
  tabs: {
    id: T
    label: string
  }[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <div
      role="tablist"
      className="mb-5 inline-flex max-w-full gap-1 overflow-x-auto rounded-xl border border-border/70 bg-muted/60 p-1 shadow-xs"
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          role="tab"
          type="button"
          aria-selected={value === tab.id}
          onClick={() => onChange(tab.id)}
          className={cn(
            "relative whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-medium transition-all duration-200",
            value === tab.id
              ? "bg-card text-foreground shadow-sm ring-1 ring-border/60"
              : "text-muted-foreground hover:bg-card/60 hover:text-foreground",
          )}
        >
          {tab.label}
          {value === tab.id && (
            <span
              aria-hidden
              className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-accent"
            />
          )}
        </button>
      ))}
    </div>
  )
}
