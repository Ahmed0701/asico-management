import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { I18nextProvider } from "react-i18next"
import { MemoryRouter } from "react-router"
import { beforeEach, describe, expect, it, vi } from "vitest"
import i18n from "@/shared/i18n"
import type { DonePayments } from "../api"
import DonePaymentsPage from "./DonePaymentsPage"

const http = vi.hoisted(() => ({ get: vi.fn() }))
vi.mock("@/shared/api/client", async (importActual) => ({
  ...(await importActual<typeof import("@/shared/api/client")>()),
  api: http,
}))

const payment = (
  id: string,
  villaNumber: string,
  from: number,
  to: number,
  amountMinor: number,
) => ({
  id,
  villa: { id: `v-${id}`, villaNumber, location: "Sabah . B1 . 2" },
  fromRatio: from,
  ratio: to,
  amountMinor,
  workOrderMinor: 10_000_000,
  paidAt: "2026-12-01T08:00:00.000Z",
  paidBy: { id: "u1", name: "Mona" },
  manual: false,
  note: null,
})

const december: DonePayments = {
  months: [
    { month: "2026-12", count: 3, totalMinor: 9_000_000 },
    { month: "2026-11", count: 1, totalMinor: 1_000_000 },
  ],
  month: "2026-12",
  totalMinor: 9_000_000,
  groups: [
    {
      contractor: { id: "c1", name: "Atlas" },
      count: 2,
      totalMinor: 7_000_000,
      payments: [
        payment("p1", "V-2", 20, 60, 4_000_000),
        payment("p2", "V-10", 0, 30, 3_000_000),
      ],
    },
    {
      contractor: { id: "c2", name: "Nile Builders" },
      count: 1,
      totalMinor: 2_000_000,
      payments: [payment("p3", "V-3", 40, 60, 2_000_000)],
    },
  ],
}

function renderPage() {
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <I18nextProvider i18n={i18n}>
        <MemoryRouter>
          <DonePaymentsPage />
        </MemoryRouter>
      </I18nextProvider>
    </QueryClientProvider>,
  )
}

beforeEach(async () => {
  http.get.mockReset()
  await i18n.changeLanguage("en")
})

describe("DonePaymentsPage", () => {
  it("shows the latest month, grouped by contractor, with each total and the progress each payment covered", async () => {
    http.get.mockResolvedValue({ data: { data: december } })
    renderPage()

    const groups = await screen.findAllByTestId("done-payments-group")
    expect(groups).toHaveLength(2)
    expect(within(groups[0]!).getByText("Atlas")).toBeTruthy()
    expect(within(groups[0]!).getByText(/7,000/)).toBeTruthy()
    expect(within(groups[0]!).getByText("20% to 60%")).toBeTruthy()
    expect(within(groups[1]!).getByText("Nile Builders")).toBeTruthy()
    expect(screen.getByTestId("done-payments-total").textContent).toMatch(
      /9,000/,
    )
    expect(http.get).toHaveBeenCalledWith(
      "/progress-payments/done",
      expect.objectContaining({ params: {} }),
    )
  })

  it("asks for another month when it is chosen", async () => {
    http.get.mockResolvedValue({ data: { data: december } })
    renderPage()
    fireEvent.change(await screen.findByLabelText("Month"), {
      target: { value: "2026-11" },
    })
    await waitFor(() =>
      expect(http.get).toHaveBeenCalledWith(
        "/progress-payments/done",
        expect.objectContaining({ params: { month: "2026-11" } }),
      ),
    )
  })

  it("says so when no payment was ever made", async () => {
    http.get.mockResolvedValue({
      data: { data: { months: [], month: null, totalMinor: 0, groups: [] } },
    })
    renderPage()
    expect(
      await screen.findByText("No payment has been made yet."),
    ).toBeTruthy()
  })
})
