import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useTranslation } from "react-i18next"
import { z } from "zod"
import Button from "@/shared/ui/Button"
import { Textarea } from "@/shared/ui/Field"
import Modal from "@/shared/ui/Modal"

const workStopSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(1, "villas.workStop.reasonRequired")
    .max(500, "villas.workStop.reasonTooLong"),
})

type WorkStopValues = z.infer<typeof workStopSchema>

/** Asks why the villa's work is being stopped, then stops it. */
export default function VillaWorkStopDialog({
  open,
  villaNumber,
  pending,
  onClose,
  onConfirm,
}: {
  open: boolean
  villaNumber: string
  pending: boolean
  onClose: () => void
  onConfirm: (reason: string) => Promise<void>
}) {
  const { t } = useTranslation()
  const form = useForm<WorkStopValues>({
    resolver: zodResolver(workStopSchema),
    defaultValues: { reason: "" },
  })
  const close = () => {
    if (pending) return
    form.reset({ reason: "" })
    onClose()
  }
  const submit = form.handleSubmit(async (values) => {
    await onConfirm(values.reason.trim())
    form.reset({ reason: "" })
  })

  return (
    <Modal
      open={open}
      onClose={close}
      title={t("villas.workStop.dialogTitle", { name: villaNumber })}
      size="sm"
      footer={
        <>
          <Button type="button" autoFocus disabled={pending} onClick={close}>
            {t("common.cancel")}
          </Button>
          <Button
            type="submit"
            form="villa-work-stop-form"
            variant="danger"
            icon="x"
            disabled={pending}
          >
            {t("villas.workStop.stop")}
          </Button>
        </>
      }
    >
      <form
        id="villa-work-stop-form"
        noValidate
        className="space-y-3"
        onSubmit={submit}
      >
        <p className="rounded-lg bg-danger-soft px-3 py-2 text-sm text-danger">
          {t("villas.workStop.dialogBody")}
        </p>
        <Textarea
          label={t("villas.workStop.reason")}
          placeholder={t("villas.workStop.reasonPlaceholder")}
          error={form.formState.errors.reason?.message}
          maxLength={500}
          rows={4}
          dir="auto"
          {...form.register("reason")}
        />
      </form>
    </Modal>
  )
}
