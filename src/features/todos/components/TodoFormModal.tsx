import { useEffect, useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useTranslation } from "react-i18next"
import { useVillaOptionsQuery } from "@/features/villas/api"
import { toApiError } from "@/shared/api/errors"
import {
  fullWrite,
  idempotencyWrite,
  resolveWriteSafetyClientMessage,
  useIdempotencyKey,
} from "@/shared/api/write-safety"
import { toast } from "@/shared/lib/toast"
import Button from "@/shared/ui/Button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
} from "@/shared/ui/form"
import I18nFormError from "@/shared/ui/I18nFormError"
import { Input } from "@/shared/ui/input"
import Modal from "@/shared/ui/Modal"
import { SearchSelect } from "@/shared/ui/search-select"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select"
import { Textarea } from "@/shared/ui/textarea"
import {
  TODO_PRIORITIES,
  useCreateTodoMutation,
  useUpdateTodoMutation,
  type Todo,
  type TodoInput,
  type TodoUpdate,
} from "../api"
import { todoFormSchema, type TodoFormValues } from "../schema"

const FIELDS: Array<keyof TodoInput> = [
  "villaId",
  "text",
  "dueDate",
  "priority",
]

function valuesOf(item?: Todo, defaultVillaId?: string): TodoFormValues {
  return {
    villaId: item?.villa?.id ?? defaultVillaId ?? "",
    text: item?.text ?? "",
    dueDate: item?.dueDate ?? "",
    priority: item?.priority ?? "MEDIUM",
  }
}

// What the server takes: an empty villa or date is null.
function inputOf(values: TodoFormValues): TodoInput {
  return {
    villaId: values.villaId || null,
    text: values.text.trim(),
    dueDate: values.dueDate || null,
    priority: values.priority,
  }
}

type Props = {
  open: boolean
  item?: Todo
  /** A new to-do starts with this villa picked (the villa page). */
  defaultVillaId?: string
  onClose: () => void
}

/** Adds a to-do, or edits `item` when it is given. */
export default function TodoFormModal({
  open,
  item,
  defaultVillaId,
  onClose,
}: Props) {
  if (!open) return null
  return (
    <Inner
      key={item?.id ?? "new"}
      item={item}
      defaultVillaId={defaultVillaId}
      onClose={onClose}
    />
  )
}

type InnerProps = {
  item?: Todo
  defaultVillaId?: string
  onClose: () => void
}

function Inner({ item, defaultVillaId, onClose }: InnerProps) {
  const { t } = useTranslation()
  const villas = useVillaOptionsQuery()
  const create = useCreateTodoMutation()
  const update = useUpdateTodoMutation()
  const idempotency = useIdempotencyKey(true)
  const [formError, setFormError] = useState<string | null>(null)
  const pending = create.isPending || update.isPending

  const form = useForm<TodoFormValues>({
    resolver: zodResolver(todoFormSchema),
    defaultValues: valuesOf(item, defaultVillaId),
  })

  useEffect(() => {
    const sub = form.watch(() => idempotency.onEditAfterReject())
    return () => sub.unsubscribe()
  }, [form, idempotency])

  const submit = form.handleSubmit(async (values) => {
    setFormError(null)
    const input = inputOf(values)
    try {
      if (item) {
        // Only what changed is sent.
        const before = inputOf(valuesOf(item))
        const patch: TodoUpdate = {}
        for (const key of FIELDS) {
          if (input[key] !== before[key]) {
            Object.assign(patch, { [key]: input[key] })
          }
        }
        if (Object.keys(patch).length > 0) {
          await update.mutateAsync({
            id: item.id,
            input: patch,
            write: fullWrite(idempotency.getKey(), item.version),
          })
        }
      } else {
        await create.mutateAsync({
          input,
          write: idempotencyWrite(idempotency.getKey()),
        })
        toast.success(t("todos.added"))
      }
      idempotency.resetKey()
      onClose()
    } catch (err) {
      idempotency.markRejected()
      setFormError(resolveWriteSafetyClientMessage(t, toApiError(err)))
    }
  })

  const villaOptions = (villas.data ?? []).map((v) => ({
    value: v.id,
    label: v.villaNumber,
  }))

  return (
    <Modal
      open
      onClose={pending ? () => {} : onClose}
      title={item ? t("todos.editTitle") : t("todos.addTitle")}
      footer={
        <>
          <Button type="button" onClick={onClose} disabled={pending}>
            {t("common.cancel")}
          </Button>
          <Button
            type="submit"
            form="todo-form"
            variant="primary"
            disabled={pending}
          >
            {t("common.save")}
          </Button>
        </>
      }
    >
      <Form {...form}>
        <form
          id="todo-form"
          className="space-y-4"
          onSubmit={(e) => void submit(e)}
        >
          <FormField
            control={form.control}
            name="villaId"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>{t("todos.fieldVilla")}</FormLabel>
                <FormControl>
                  <SearchSelect
                    value={field.value}
                    onChange={field.onChange}
                    options={villaOptions}
                    loading={villas.isLoading}
                    clearable
                    placeholder={t("todos.pickVilla")}
                  />
                </FormControl>
                <I18nFormError message={fieldState.error?.message} />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="text"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>{t("todos.fieldText")}</FormLabel>
                <FormControl>
                  <Textarea rows={4} maxLength={4000} dir="auto" {...field} />
                </FormControl>
                <I18nFormError message={fieldState.error?.message} />
              </FormItem>
            )}
          />
          <div className="grid gap-4 sm:grid-cols-2 sm:items-start">
            <FormField
              control={form.control}
              name="dueDate"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>{t("todos.fieldDueDate")}</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <I18nFormError message={fieldState.error?.message} />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="priority"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>{t("todos.fieldPriority")}</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {TODO_PRIORITIES.map((p) => (
                        <SelectItem key={p} value={p}>
                          {t(`todos.priority.${p}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <I18nFormError message={fieldState.error?.message} />
                </FormItem>
              )}
            />
          </div>
          {formError && (
            <p role="alert" className="text-sm text-danger">
              {formError}
            </p>
          )}
        </form>
      </Form>
    </Modal>
  )
}
