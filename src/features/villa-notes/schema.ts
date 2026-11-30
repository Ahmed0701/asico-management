import { z } from "zod"
import { VILLA_NOTE_MAX_LENGTH } from "./api"

// The checks the server makes on a note: trimmed, 1 to 2000 characters.
export const villaNoteFormSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, "validation.required")
    .max(VILLA_NOTE_MAX_LENGTH, "villaNotes.errors.tooLong"),
})

export type VillaNoteFormValues = z.infer<typeof villaNoteFormSchema>
