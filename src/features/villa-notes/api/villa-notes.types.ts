import type { WriteRequest } from "@/shared/api/write-safety"

/** An important note about a villa. `createdBy` is null when the user who added it was deleted. */
export type VillaNote = {
  id: string
  villaId: string
  text: string
  createdBy: {
    id: string
    name: string
  } | null
  createdAt: string
  updatedAt: string
}

/** The longest note the server takes. */
export const VILLA_NOTE_MAX_LENGTH = 2000

/** Adding a note to a villa; `write` carries the idempotency key. */
export type CreateVillaNoteArgs = {
  villaId: string
  text: string
  write: WriteRequest
}

/** Changing a note's text. `villaId` is the list it is kept in. */
export type UpdateVillaNoteArgs = {
  id: string
  villaId: string
  text: string
}

/** Deleting a note. `villaId` is the list it is taken out of. */
export type DeleteVillaNoteArgs = {
  id: string
  villaId: string
}
