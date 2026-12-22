import { z } from "zod"
import { optionalEmailField } from "@/shared/validation/optionalEmailField"

const PHONE_PATTERN = /^\+?[0-9][0-9 -]*$/

export const contractorFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "validation.required")
    .max(100, "validation.max100"),
  phone: z
    .string()
    .trim()
    .refine(
      (value) =>
        value.length >= 5 && value.length <= 20 && PHONE_PATTERN.test(value),
      { message: "validation.phoneInvalid" },
    ),
  // The full name for the payment paper: optional, at most 200 characters.
  fullName: z.string().trim().max(200, "validation.max200"),
  email: optionalEmailField,
  // The Kuwaiti Civil ID: empty, or exactly 12 digits.
  civilId: z
    .string()
    .trim()
    .refine((value) => value === "" || /^\d{12}$/.test(value), {
      message: "contractors.civilIdInvalid",
    }),
})

export type ContractorFormValues = z.infer<typeof contractorFormSchema>
