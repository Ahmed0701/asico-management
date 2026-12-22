import {
  usePermissions,
  NAV_ITEM_PERMISSIONS,
  NAV_ITEMS_HIDDEN_FOR_ENGINEER,
} from "@/features/auth/api"
import { NAV_GROUPS, type NavGroup } from "./navItems"

/** The menu's sections with only the pages this user may open; a section with none is left out. */
export function useVisibleNavGroups(): NavGroup[] {
  const { can, engineerScope } = usePermissions()
  return NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => {
      if (engineerScope && NAV_ITEMS_HIDDEN_FOR_ENGINEER.has(item.key))
        return false
      const perm = NAV_ITEM_PERMISSIONS[item.key]
      return !perm || can(perm)
    }),
  })).filter((group) => group.items.length > 0)
}
