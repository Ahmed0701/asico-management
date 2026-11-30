import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useTranslation } from "react-i18next"
import { StickyNote } from "lucide-react"
import { toApiError } from "@/shared/api/errors"
import {
  idempotencyWrite,
  resolveWriteSafetyClientMessage,
  useIdempotencyKey,
} from "@/shared/api/write-safety"
import { formatDate } from "@/shared/lib/format"
import { toast } from "@/shared/lib/toast"
import { Badge } from "@/shared/ui/Badge"
import Button, { IconButton } from "@/shared/ui/Button"
import CollapsibleCard from "@/shared/ui/CollapsibleCard"
import { Textarea } from "@/shared/ui/Field"
import { FormFieldsSkeleton } from "@/shared/ui/loading-skeletons"
import { ConfirmModal } from "@/shared/ui/Modal"
import {
  VILLA_NOTE_MAX_LENGTH,
  useCreateVillaNoteMutation,
  useDeleteVillaNoteMutation,
  useUpdateVillaNoteMutation,
  useVillaNotesQuery,
  type VillaNote,
} from "../api"
import { villaNoteFormSchema, type VillaNoteFormValues } from "../schema"

type Props = {
  villaId: string
  canEdit: boolean
}

const EMPTY: VillaNoteFormValues = { text: "" }

/**
 * The Important Notes of a villa, near the top of the villa page and open by default: short notes everyone opening the
 * villa should see, the newest first. Someone who may change the villa adds, edits and deletes them.
 */
export default function VillaImportantNotesCard({ villaId, canEdit }: Props) {
  const { t } = useTranslation()
  const query = useVillaNotesQuery(villaId)
  const create = useCreateVillaNoteMutation()
  const update = useUpdateVillaNoteMutation()
  const remove = useDeleteVillaNoteMutation()
  const idempotency = useIdempotencyKey(true)
  // The note being changed in the form; null: adding a new one.
  const [editing, setEditing] = useState<VillaNote | null>(null)
  const [deleting, setDeleting] = useState<VillaNote | null>(null)
  const form = useForm<VillaNoteFormValues>({
    resolver: zodResolver(villaNoteFormSchema),
    defaultValues: EMPTY,
  })
  const notes = query.data ?? []
  const pending = create.isPending || update.isPending

  const startEdit = (note: VillaNote) => {
    setEditing(note)
    form.reset({ text: note.text })
  }
  const stopEdit = () => {
    setEditing(null)
    form.reset(EMPTY)
  }

  const save = form.handleSubmit(async ({ text }) => {
    try {
      if (editing) {
        await update.mutateAsync({ id: editing.id, villaId, text })
        toast.success(t("villaNotes.saved"))
        stopEdit()
        return
      }
      await create.mutateAsync({
        villaId,
        text,
        write: idempotencyWrite(idempotency.getKey()),
      })
      idempotency.resetKey()
      form.reset(EMPTY)
      toast.success(t("villaNotes.added"))
    } catch (err) {
      if (!editing) idempotency.markRejected()
      form.setError("text", {
        message: resolveWriteSafetyClientMessage(t, toApiError(err)),
      })
    }
  })

  const confirmDelete = async () => {
    if (!deleting) return
    try {
      await remove.mutateAsync({ id: deleting.id, villaId })
      if (editing?.id === deleting.id) stopEdit()
      toast.success(t("villaNotes.deleted"))
    } catch (err) {
      toast.error(toApiError(err).message)
    } finally {
      setDeleting(null)
    }
  }

  return (
    <CollapsibleCard
      title={t("villaNotes.title")}
      icon={StickyNote}
      defaultOpen
      badges={
        notes.length > 0 && (
          <Badge tone="warn">
            {t("villaNotes.count", { count: notes.length })}
          </Badge>
        )
      }
    >
      <div className="grid gap-3">
        {canEdit && (
          <form
            className="grid gap-2"
            onSubmit={(e) => void save(e)}
            data-testid="villa-note-form"
          >
            <Textarea
              label={
                editing ? t("villaNotes.editLabel") : t("villaNotes.addLabel")
              }
              placeholder={t("villaNotes.placeholder")}
              maxLength={VILLA_NOTE_MAX_LENGTH}
              dir="auto"
              rows={2}
              error={form.formState.errors.text?.message}
              {...form.register("text")}
            />
            <div className="flex gap-2">
              <Button
                type="submit"
                size="sm"
                variant="primary"
                icon={editing ? "check" : "plus"}
                disabled={pending}
              >
                {editing ? t("common.save") : t("villaNotes.add")}
              </Button>
              {editing && (
                <Button
                  type="button"
                  size="sm"
                  onClick={stopEdit}
                  disabled={pending}
                >
                  {t("common.cancel")}
                </Button>
              )}
            </div>
          </form>
        )}

        {query.isError ? (
          <p role="alert" className="text-sm text-danger">
            {toApiError(query.error).message}
          </p>
        ) : query.isLoading ? (
          <FormFieldsSkeleton fields={2} />
        ) : notes.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-sm text-muted-foreground">
            {t("villaNotes.empty")}
          </p>
        ) : (
          <ul className="grid gap-2">
            {notes.map((note) => (
              <li
                key={note.id}
                className="flex items-start gap-3 rounded-lg border border-border border-s-4 border-s-progress bg-progress-soft/40 px-3 py-2.5"
              >
                <div className="min-w-0 flex-1">
                  <p
                    className="whitespace-pre-wrap break-words text-sm"
                    dir="auto"
                  >
                    {note.text}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {t("villaNotes.addedBy", {
                      name: note.createdBy?.name ?? t("villaNotes.deletedUser"),
                      at: formatDate(note.createdAt),
                    })}
                    {note.updatedAt !== note.createdAt &&
                      ` · ${t("villaNotes.edited")}`}
                  </p>
                </div>
                {canEdit && (
                  <div className="flex shrink-0 gap-1">
                    <IconButton
                      icon="edit"
                      label={t("villaNotes.edit")}
                      onClick={() => startEdit(note)}
                    />
                    <IconButton
                      icon="trash"
                      variant="danger"
                      label={t("villaNotes.delete")}
                      onClick={() => setDeleting(note)}
                    />
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      <ConfirmModal
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title={t("villaNotes.deleteTitle")}
        message={t("villaNotes.deleteBody")}
        confirmPending={remove.isPending}
      />
    </CollapsibleCard>
  )
}
