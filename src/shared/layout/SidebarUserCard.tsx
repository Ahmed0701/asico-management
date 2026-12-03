import { NavLink } from "react-router"
import { useTranslation } from "react-i18next"
import { useMeQuery } from "@/features/auth/api"
import { cn } from "../lib/cn"
import { Avatar } from "../list/cells"
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip"
import { useUiDirection } from "../lib/useUiDirection"

type Props = {
  collapsed: boolean
  onNavigate: () => void
}

/** Who is signed in, at the foot of the menu: their initials, name and role. A click opens their profile. */
export default function SidebarUserCard({ collapsed, onNavigate }: Props) {
  const { t } = useTranslation()
  const direction = useUiDirection()
  const { data: me } = useMeQuery()
  if (!me) return null
  const role = t(`roles.${me.role}`)

  const card = (
    <NavLink
      to="/profile"
      onClick={onNavigate}
      aria-label={`${me.name}, ${role}`}
      className={cn(
        "group/user flex items-center gap-2.5 rounded-xl px-2 py-2 outline-none transition-colors duration-200",
        "hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-accent/60",
        collapsed && "lg:justify-center lg:px-0",
      )}
    >
      <Avatar
        name={me.name}
        className="size-8 bg-accent/12 text-[11px] text-accent ring-2 ring-card transition-transform duration-200 group-hover/user:scale-105"
      />
      <span className={cn("min-w-0 flex-1", collapsed && "lg:hidden")}>
        <span className="block truncate text-sm font-semibold" dir="auto">
          {me.name}
        </span>
        <span className="block truncate text-xs text-muted-foreground">
          {role}
        </span>
      </span>
    </NavLink>
  )

  if (!collapsed) return card
  return (
    <Tooltip>
      <TooltipTrigger asChild>{card}</TooltipTrigger>
      <TooltipContent
        side={direction === "rtl" ? "left" : "right"}
        className="max-lg:hidden"
      >
        {me.name}
      </TooltipContent>
    </Tooltip>
  )
}
