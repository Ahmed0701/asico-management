import { useTranslation } from "react-i18next"
import { Badge } from "@/shared/ui/Badge"
import type { TodoPriority } from "../api"

const TONE = {
  LOW: "neutral",
  MEDIUM: "info",
  HIGH: "danger",
} as const

export default function TodoPriorityBadge({
  priority,
}: {
  priority: TodoPriority
}) {
  const { t } = useTranslation()
  return <Badge tone={TONE[priority]}>{t(`todos.priority.${priority}`)}</Badge>
}
