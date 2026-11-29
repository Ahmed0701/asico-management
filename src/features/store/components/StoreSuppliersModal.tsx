import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useTranslation } from "react-i18next"
import { applyApiFieldErrors } from "@/features/auth/api/formErrors"
import { toApiError } from "@/shared/api/errors"
import {
  idempotencyWrite,
  resolveWriteSafetyClientMessage,
  useIdempotencyKey,
} from "@/shared/api/write-safety"
import { toast } from "@/shared/lib/toast"
import { Badge } from "@/shared/ui/Badge"
import Button, { IconButton } from "@/shared/ui/Button"
import { Form } from "@/shared/ui/form"
import { FormTextField } from "@/shared/ui/form-text-field"
import { FormFieldsSkeleton } from "@/shared/ui/loading-skeletons"
import Modal, { ConfirmModal } from "@/shared/ui/Modal"
import {
  useCreateStoreSupplierMutation,
  useDeleteStoreSupplierMutation,
  useStoreSuppliersQuery,
  useUpdateStoreSupplierMutation,
  type StoreSupplier,
} from "../api"
import {
  storeSupplierFormSchema,
  type StoreSupplierFormValues,
} from "../schema"

type Props = {
  open: boolean
  canCreate: boolean
  canEdit: boolean
  canDelete: boolean
  onClose: () => void
}

const EMPTY: StoreSupplierFormValues = { name: "", phone: "", notes: "" }

/**
 * The suppliers the store buys from: add one, change one, or delete one (its receipts keep its name). A receipt picks its
 * supplier from this list.
 */
export default function StoreSuppliersModal({
  open,
  canCreate,
  canEdit,
  canDelete,
  onClose,
}: Props) {
  if (!open) return null
  return (
    <Inner
      canCreate={canCreate}
      canEdit={canEdit}
      canDelete={canDelete}
      onClose={onClose}
    />
  )
}

function Inner({
  canCreate,
  canEdit,
  canDelete,
  onClose,
}: Omit<Props, "open">) {
  const { t } = useTranslation()
  const suppliers = useStoreSuppliersQuery()
  const create = useCreateStoreSupplierMutation()
  const update = useUpdateStoreSupplierMutation()
  const remove = useDeleteStoreSupplierMutation()
  const idempotency = useIdempotencyKey(true)
  // The supplier being changed in the form above the list; null: adding a new one.
  const [editing, setEditing] = useState<StoreSupplier | null>(null)
  const form = useForm<StoreSupplierFormValues>({
    resolver: zodResolver(storeSupplierFormSchema),
    defaultValues: EMPTY,
  })
  const showForm = editing ? canEdit : canCreate

  const startEdit = (supplier: StoreSupplier) => {
    setEditing(supplier)
    form.reset({
      name: supplier.name,
      phone: supplier.phone ?? "",
      notes: supplier.notes ?? "",
    })
  }
  const stopEdit = () => {
    setEditing(null)
    form.reset(EMPTY)
  }

  const save = form.handleSubmit(async (values) => {
    const input = {
      name: values.name.trim(),
      phone: values.phone.trim() || null,
      notes: values.notes.trim() || null,
    }
    try {
      if (editing) {
        await update.mutateAsync({ id: editing.id, input })
        toast.success(t("store.supplierSaved", { name: input.name }))
        stopEdit()
        return
      }
      await create.mutateAsync({
        input,
        write: idempotencyWrite(idempotency.getKey()),
      })
      idempotency.resetKey()
      form.reset(EMPTY)
      toast.success(t("store.supplierAdded", { name: input.name }))
    } catch (err) {
      const parsed = toApiError(err)
      if (!editing) idempotency.markRejected()
      applyApiFieldErrors(parsed, form.setError)
      form.setError("name", {
        message: resolveWriteSafetyClientMessage(t, parsed),
      })
    }
  })

  // Deleting asks first. The receipts that named the supplier keep its name.
  const [deleting, setDeleting] = useState<StoreSupplier | null>(null)
  const confirmDelete = async () => {
    if (!deleting) return
    try {
      await remove.mutateAsync(deleting.id)
      if (editing?.id === deleting.id) stopEdit()
      toast.success(t("store.supplierDeleted", { name: deleting.name }))
    } catch (err) {
      toast.error(toApiError(err).message)
    } finally {
      setDeleting(null)
    }
  }

  const rows = suppliers.data ?? []
  const pending = create.isPending || update.isPending

  return (
    <>
      <Modal open size="lg" onClose={onClose} title={t("store.suppliers")}>
        <div className="grid gap-5">
          {showForm && (
            <Form {...form}>
              <form
                className="grid items-start gap-3 sm:grid-cols-2"
                onSubmit={(e) => void save(e)}
              >
                <FormTextField
                  control={form.control}
                  name="name"
                  label={t("store.supplierName")}
                  maxLength={120}
                  dir="auto"
                />
                <FormTextField
                  control={form.control}
                  name="phone"
                  label={t("store.supplierPhone")}
                  maxLength={40}
                  inputMode="tel"
                  dir="ltr"
                />
                <div className="sm:col-span-2">
                  <FormTextField
                    control={form.control}
                    name="notes"
                    label={t("store.notes")}
                    maxLength={1000}
                    dir="auto"
                  />
                </div>
                <div className="flex gap-2 sm:col-span-2">
                  <Button
                    type="submit"
                    variant="primary"
                    icon={editing ? "check" : "plus"}
                    disabled={pending}
                  >
                    {editing ? t("common.save") : t("store.addSupplier")}
                  </Button>
                  {editing && (
                    <Button type="button" onClick={stopEdit} disabled={pending}>
                      {t("common.cancel")}
                    </Button>
                  )}
                </div>
              </form>
            </Form>
          )}
          {suppliers.isLoading ? (
            <FormFieldsSkeleton fields={3} />
          ) : rows.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t("store.noSuppliers")}
            </p>
          ) : (
            <ul
              className="divide-y divide-border rounded-lg border border-border"
              data-testid="store-suppliers"
            >
              {rows.map((supplier) => (
                <li
                  key={supplier.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                >
                  <span className="grid min-w-0">
                    <span className="text-sm font-medium" dir="auto">
                      {supplier.name}
                    </span>
                    {(supplier.phone || supplier.notes) && (
                      <span
                        className="truncate text-xs text-muted-foreground"
                        dir="auto"
                      >
                        {[supplier.phone, supplier.notes]
                          .filter(Boolean)
                          .join(", ")}
                      </span>
                    )}
                  </span>
                  <span className="flex items-center gap-2">
                    <Badge>
                      {t("store.receiptCount", {
                        count: supplier.receiptCount,
                      })}
                    </Badge>
                    {canEdit && (
                      <IconButton
                        icon="edit"
                        label={t("store.editSupplierOf", {
                          name: supplier.name,
                        })}
                        onClick={() => startEdit(supplier)}
                      />
                    )}
                    {canDelete && (
                      <IconButton
                        icon="trash"
                        variant="danger"
                        label={t("store.deleteSupplierOf", {
                          name: supplier.name,
                        })}
                        onClick={() => setDeleting(supplier)}
                      />
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Modal>
      <ConfirmModal
        open={deleting !== null}
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title={t("store.deleteSupplierTitle")}
        message={t("store.deleteSupplierBody", { name: deleting?.name ?? "" })}
        confirmLabel={t("common.delete")}
        confirmPending={remove.isPending}
      />
    </>
  )
}
