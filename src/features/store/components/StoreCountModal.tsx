import { useState } from "react"
import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { toApiError } from "@/shared/api/errors"
import { idempotencyWrite, useIdempotencyKey } from "@/shared/api/write-safety"
import { toast } from "@/shared/lib/toast"
import Button from "@/shared/ui/Button"
import { Input } from "@/shared/ui/input"
import { TableBodySkeleton } from "@/shared/ui/loading-skeletons"
import Modal from "@/shared/ui/Modal"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table"
import { useCreateStoreCountMutation, useStoreItemsQuery } from "../api"
import { formatQuantity, unitLabel } from "../lib/storeFormat"
import ColoredItemName from "./ColoredItemName"

// A counted quantity: empty (not counted), or a number of 0 or more with at most two decimals.
const QUANTITY = /^\d{1,10}(\.\d{1,2})?$/

type CountValues = {
  counts: Record<string, string>
  note: string
}

type CountLine = {
  itemId: string
  counted: number
}

type Props = {
  /** The store counted; missing: closed. */
  warehouseId?: string
  storeName: string
  open: boolean
  onClose: () => void
}

/**
 * A stock count of the store on screen: every active item with its stock, and a field for what was counted. Only the filled
 * fields are sent; the items whose count differs are corrected to it, the others are left.
 */
export default function StoreCountModal({
  open,
  warehouseId,
  storeName,
  onClose,
}: Props) {
  if (!open || !warehouseId) return null
  return (
    <Inner warehouseId={warehouseId} storeName={storeName} onClose={onClose} />
  )
}

function Inner({
  warehouseId,
  storeName,
  onClose,
}: {
  warehouseId: string
  storeName: string
  onClose: () => void
}) {
  const { t } = useTranslation()
  const items = useStoreItemsQuery({
    page: 1,
    limit: 1000,
    active: true,
    warehouseId,
  })
  const save = useCreateStoreCountMutation()
  const idempotency = useIdempotencyKey(true)
  const [error, setError] = useState<string | null>(null)
  const form = useForm<CountValues>({ defaultValues: { counts: {}, note: "" } })
  const rows = items.data?.data ?? []

  const submit = form.handleSubmit(async (values) => {
    setError(null)
    const lines: CountLine[] = []
    for (const row of rows) {
      const text = (values.counts[row.id] ?? "").trim()
      if (text === "") continue
      if (!QUANTITY.test(text)) {
        setError(t("store.countInvalid", { name: row.name }))
        return
      }
      lines.push({ itemId: row.id, counted: Number(text) })
    }
    if (lines.length === 0) {
      setError(t("store.countEmpty"))
      return
    }
    try {
      const result = await save.mutateAsync({
        input: { warehouseId, note: values.note.trim() || null, lines },
        write: idempotencyWrite(idempotency.getKey()),
      })
      idempotency.resetKey()
      toast.success(
        t("store.countSaved", {
          adjusted: result.adjusted,
          unchanged: result.unchanged,
        }),
      )
      onClose()
    } catch (err) {
      idempotency.markRejected()
      setError(toApiError(err).message)
    }
  })

  return (
    <Modal
      open
      size="lg"
      onClose={save.isPending ? () => {} : onClose}
      title={t("store.countTitle", { store: storeName })}
      footer={
        <>
          <Button type="button" onClick={onClose} disabled={save.isPending}>
            {t("common.cancel")}
          </Button>
          <Button
            type="submit"
            form="store-count-form"
            variant="primary"
            disabled={save.isPending || rows.length === 0}
          >
            {t("store.countSave")}
          </Button>
        </>
      }
    >
      <form
        id="store-count-form"
        className="grid gap-3"
        onSubmit={(e) => void submit(e)}
      >
        <p className="text-sm text-muted-foreground">{t("store.countHint")}</p>
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
        <div className="max-h-[55vh] overflow-auto rounded-lg border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="px-3 py-2">{t("store.item")}</TableHead>
                <TableHead className="px-3 py-2">{t("store.stock")}</TableHead>
                <TableHead className="px-3 py-2">
                  {t("store.countedQuantity")}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.isLoading ? (
                <TableBodySkeleton columns={3} rows={6} />
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={3}
                    className="px-3 py-8 text-center text-sm text-muted-foreground"
                  >
                    {t("store.empty")}
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="px-3 py-2 text-sm">
                      <ColoredItemName
                        name={row.name}
                        factory={row.factory?.name}
                      />
                    </TableCell>
                    <TableCell className="px-3 py-2 text-sm tabular-nums">
                      {formatQuantity(row.quantity)}{" "}
                      <span className="text-muted-foreground">
                        {unitLabel(row.unit)}
                      </span>
                    </TableCell>
                    <TableCell className="w-36 px-3 py-2">
                      <Input
                        className="h-8"
                        inputMode="decimal"
                        aria-label={t("store.countedOf", { name: row.name })}
                        placeholder={formatQuantity(row.quantity)}
                        {...form.register(`counts.${row.id}`)}
                      />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        <Input
          aria-label={t("store.note")}
          placeholder={t("store.countNotePlaceholder")}
          maxLength={1000}
          dir="auto"
          {...form.register("note")}
        />
      </form>
    </Modal>
  )
}
