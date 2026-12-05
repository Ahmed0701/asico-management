import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { I18nextProvider } from "react-i18next"
import { MemoryRouter } from "react-router"
import { http, HttpResponse } from "msw"
import { describe, expect, it } from "vitest"
import i18n from "@/shared/i18n"
import { setAccessToken } from "@/shared/auth/accessToken"
import { server } from "@/test/msw/server"
import type { Todo } from "../api"
import VillaTodosCard from "./VillaTodosCard"

const base: Todo = {
  id: "t1",
  text: "Fix the meter",
  villa: { id: "v1", villaNumber: "V-1", location: "Block 1" },
  dueDate: "2020-01-15",
  priority: "HIGH",
  done: false,
  doneAt: null,
  overdue: true,
  createdBy: { id: "u1", name: "Root" },
  version: 2,
  createdAt: "2026-12-01T08:00:00.000Z",
  updatedAt: "2026-12-01T08:00:00.000Z",
}

function renderCard() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <I18nextProvider i18n={i18n}>
        <MemoryRouter>
          <VillaTodosCard villaId="v1" canCreate canUpdate />
        </MemoryRouter>
      </I18nextProvider>
    </QueryClientProvider>,
  )
}

describe("VillaTodosCard", () => {
  it("lists the villa's open to-dos with the overdue count, and asks only for this villa's open ones", async () => {
    setAccessToken("seed-token")
    let asked: URLSearchParams | undefined
    server.use(
      http.get("*/todos", ({ request }) => {
        asked = new URL(request.url).searchParams
        return HttpResponse.json({
          data: [
            base,
            {
              ...base,
              id: "t2",
              text: "Order cables",
              overdue: false,
              dueDate: null,
            },
          ],
          meta: { page: 1, limit: 100, total: 2, totalPages: 1 },
        })
      }),
    )
    renderCard()

    expect(await screen.findByText("Fix the meter")).toBeInTheDocument()
    expect(screen.getByText("Order cables")).toBeInTheDocument()
    expect(screen.getByText("2 open")).toBeInTheDocument()
    expect(screen.getByText("1 overdue")).toBeInTheDocument()
    expect(asked?.get("villaId")).toBe("v1")
    expect(asked?.get("done")).toBe("false")
    expect(
      screen
        .getByRole("link", { name: i18n.t("todos.villa.openAll") })
        .getAttribute("href"),
    ).toBe("/todos?villaId=v1")
  })

  it("checks a to-do as done with the version it read", async () => {
    setAccessToken("seed-token")
    let body: unknown
    let ifMatch: string | null = null
    server.use(
      http.get("*/todos", () =>
        HttpResponse.json({
          data: [base],
          meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
        }),
      ),
      http.patch("*/todos/t1", async ({ request }) => {
        body = await request.json()
        ifMatch = request.headers.get("If-Match")
        return HttpResponse.json({ data: { ...base, done: true } })
      }),
    )
    renderCard()

    fireEvent.click(
      await screen.findByRole("checkbox", {
        name: i18n.t("todos.markDone", { name: "Fix the meter" }),
      }),
    )
    await waitFor(() => expect(body).toEqual({ done: true }))
    expect(ifMatch).toContain("2")
  })

  it("says so when the villa has no open to-dos", async () => {
    setAccessToken("seed-token")
    server.use(
      http.get("*/todos", () =>
        HttpResponse.json({
          data: [],
          meta: { page: 1, limit: 100, total: 0, totalPages: 0 },
        }),
      ),
    )
    renderCard()
    expect(
      await screen.findByText(i18n.t("todos.villa.empty")),
    ).toBeInTheDocument()
  })
})
