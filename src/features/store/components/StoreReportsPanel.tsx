import { useForm } from "react-hook-form"
import { useTranslation } from "react-i18next"
import { Input } from "@/shared/ui/input"
import { Label } from "@/shared/ui/label"
import { TableBodySkeleton } from "@/shared/ui/loading-skeletons"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table"
import Tabs from "@/shared/ui/Tabs"
import { useCallback, useState } from "react"
import { downloadExport } from "@/shared/export/downloadExport"
import { ListExportMenu } from "@/shared/export/ListExportMenu"
import {
  useStoreUsageByItemQuery,
  useStoreUsageByVillaQuery,
  type StoreReportParams,
} from "../api"
import { formatKwd, formatQuantity, unitLabel } from "../lib/storeFormat"
import ColoredItemName from "./ColoredItemName"

type Period = {
  from: string
  to: string
}

type GroupBy = "items" | "villas"

// The first and the last day of this month, YYYY-MM-DD.
function thisMonth(): Period {
  const now = new Date()
  const pad = (n: number) => String(n).padStart(2, "0")
  const last = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  const month = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`
  return { from: `${month}-01`, to: `${month}-${pad(last)}` }
}

/**
 * The usage reports of the store on screen: what came in and went out in a period (this month by default), by item or by
 * villa, with the value at the price each movement was made at.
 */
export default function StoreReportsPanel({ storeId }: { storeId?: string }) {
  const { t } = useTranslation()
  const [groupBy, setGroupBy] = useState<GroupBy>("items")
  const form = useForm<Period>({ defaultValues: thisMonth() })
  const period = form.watch()
  const params: StoreReportParams = {
    warehouseId: storeId,
    from: period.from || undefined,
    to: period.to || undefined,
  }
  const ready = storeId !== undefined
  const items = useStoreUsageByItemQuery(params, ready && groupBy === "items")
  const villas = useStoreUsageByVillaQuery(
    params,
    ready && groupBy === "villas",
  )
  const itemRows = items.data ?? []
  const villaRows = villas.data ?? []
  const total =
    groupBy === "items"
      ? itemRows.reduce((sum, row) => sum + row.issuedValueMinor, 0)
      : villaRows.reduce((sum, row) => sum + row.issuedValueMinor, 0)
  const received = itemRows.reduce(
    (sum, row) => sum + row.receivedValueMinor,
    0,
  )
  const unpriced =
    groupBy === "items"
      ? itemRows.reduce((sum, row) => sum + row.unpriced, 0)
      : villaRows.reduce((sum, row) => sum + row.unpriced, 0)
  const loading = groupBy === "items" ? items.isLoading : villas.isLoading
  const rowCount =
    groupBy === "items" ? items.data?.length : villas.data?.length

  // The file is the report on screen: the same store, period and grouping.
  const query = Object.fromEntries(
    Object.entries(params).filter(([, value]) => value),
  ) as Record<string, string>
  const queryKey = JSON.stringify(query)
  const onExport = useCallback(
    async (format: "xlsx" | "pdf", signal: AbortSignal) => {
      await downloadExport({
        path: `/store/reports/${groupBy}/export`,
        query: JSON.parse(queryKey) as Record<string, string>,
        format,
        filenameStem:
          groupBy === "items" ? "store-usage-items" : "store-usage-villas",
        signal,
      })
    },
    [groupBy, queryKey],
  )

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="grid gap-1">
          <Label htmlFor="store-report-from">{t("store.reportFrom")}</Label>
          <Input
            id="store-report-from"
            type="date"
            className="h-9 w-44"
            {...form.register("from")}
          />
        </div>
        <div className="grid gap-1">
          <Label htmlFor="store-report-to">{t("store.reportTo")}</Label>
          <Input
            id="store-report-to"
            type="date"
            className="h-9 w-44"
            {...form.register("to")}
          />
        </div>
        <ListExportMenu
          total={rowCount}
          listLoading={loading}
          onExport={onExport}
        />
        <p className="ms-auto text-sm" data-testid="store-report-total">
          {groupBy === "items" && (
            <span className="me-4">
              {t("store.reportReceivedValue", { value: formatKwd(received) })}
            </span>
          )}
          <span className="font-semibold">
            {t("store.reportIssuedValue", { value: formatKwd(total) })}
          </span>
          {unpriced > 0 && (
            <span className="ms-2 text-xs text-muted-foreground">
              {t("store.reportUnpriced", { count: unpriced })}
            </span>
          )}
        </p>
      </div>
      <Tabs<GroupBy>
        value={groupBy}
        onChange={setGroupBy}
        tabs={[
          { id: "items", label: t("store.reportByItem") },
          { id: "villas", label: t("store.reportByVilla") },
        ]}
      />
      <div className="overflow-x-auto rounded-xl border border-border bg-card">
        {groupBy === "items" ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="px-4 py-2.5">{t("store.item")}</TableHead>
                <TableHead className="px-4 py-2.5">
                  {t("store.reportReceived")}
                </TableHead>
                <TableHead className="px-4 py-2.5">
                  {t("store.reportIssued")}
                </TableHead>
                <TableHead className="px-4 py-2.5">
                  {t("store.reportIssuedValueColumn")}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableBodySkeleton columns={4} rows={6} />
              ) : itemRows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={4}
                    className="px-4 py-10 text-center text-sm text-muted-foreground"
                  >
                    {t("store.reportEmpty")}
                  </TableCell>
                </TableRow>
              ) : (
                itemRows.map((row) => (
                  <TableRow key={row.itemId}>
                    <TableCell className="px-4 py-3 text-sm">
                      <ColoredItemName
                        name={row.name}
                        factory={row.factory ?? undefined}
                      />
                    </TableCell>
                    <TableCell className="px-4 py-3 text-sm tabular-nums">
                      {formatQuantity(row.received)} {unitLabel(row.unit)}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-sm tabular-nums">
                      {formatQuantity(row.issued)} {unitLabel(row.unit)}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-sm tabular-nums">
                      {formatKwd(row.issuedValueMinor)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="px-4 py-2.5">
                  {t("store.villa")}
                </TableHead>
                <TableHead className="px-4 py-2.5">
                  {t("store.reportIssues")}
                </TableHead>
                <TableHead className="px-4 py-2.5">
                  {t("store.reportIssuedValueColumn")}
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableBodySkeleton columns={3} rows={6} />
              ) : villaRows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={3}
                    className="px-4 py-10 text-center text-sm text-muted-foreground"
                  >
                    {t("store.reportEmpty")}
                  </TableCell>
                </TableRow>
              ) : (
                villaRows.map((row) => (
                  <TableRow key={row.villaId}>
                    <TableCell className="px-4 py-3 text-sm font-medium">
                      {row.villaNumber}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-sm tabular-nums">
                      {row.issues}
                    </TableCell>
                    <TableCell className="px-4 py-3 text-sm tabular-nums">
                      {formatKwd(row.issuedValueMinor)}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  )
}
