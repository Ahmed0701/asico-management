import { z } from "zod"
import { TODO_PRIORITIES } from "./api"

/** The to-do form: the to-do itself is required; the villa and the due date are optional (empty means none). */
export const todoFormSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, { message: "todos.errors.text" })
    .max(4000, { message: "todos.errors.textLong" }),
  villaId: z.string(),
  dueDate: z
    .string()
    .regex(/^(\d{4}-\d{2}-\d{2})?$/, { message: "validation.dateInvalid" }),
  priority: z.enum(TODO_PRIORITIES),
})

export type TodoFormValues = z.infer<typeof todoFormSchema>
