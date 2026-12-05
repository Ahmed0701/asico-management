import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { I18nextProvider } from "react-i18next"
import { http, HttpResponse } from "msw"
import { describe, expect, it, vi } from "vitest"
import i18n from "@/shared/i18n"
import { setAccessToken } from "@/shared/auth/accessToken"
import { server } from "@/test/msw/server"
import type { Todo } from "../api"
import TodoFormModal from "./TodoFormModal"

const TODO: Todo = {
  id: "t1",
  text: "Call the owner",
  villa: { id: "v1", villaNumber: "V-1", location: "Block 1" },
  dueDate: "2030-01-15",
  priority: "HIGH",
  done: false,
  doneAt: null,
  overdue: false,
  createdBy: { id: "u1", name: "Root" },
  version: 3,
  createdAt: "2026-12-01T08:00:00.000Z",
  updatedAt: "2026-12-01T08:00:00.000Z",
}

function renderModal(item?: Todo, onClose = () => {}) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <I18nextProvider i18n={i18n}>
        <TodoFormModal open item={item} onClose={onClose} />
      </I18nextProvider>
    </QueryClientProvider>,
  )
}

function villaOptions() {
  server.use(
    http.get("*/villas/options", () =>
      HttpResponse.json({ data: [{ id: "v1", villaNumber: "V-1" }] }),
    ),
  )
}

describe("TodoFormModal", () => {
  it("asks for the to-do before sending anything", async () => {
    setAccessToken("seed-token")
    villaOptions()
    const posted = vi.fn()
    server.use(
      http.post("*/todos", () => {
        posted()
        return HttpResponse.json({ data: TODO }, { status: 201 })
      }),
    )
    renderModal()
    fireEvent.click(screen.getByRole("button", { name: i18n.t("common.save") }))
    expect(
      await screen.findByText(i18n.t("todos.errors.text")),
    ).toBeInTheDocument()
    expect(posted).not.toHaveBeenCalled()
  })

  it("adds a general to-do: no villa and no date are sent as null, Medium by default", async () => {
    setAccessToken("seed-token")
    villaOptions()
    let body: unknown
    server.use(
      http.post("*/todos", async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ data: TODO }, { status: 201 })
      }),
    )
    const onClose = vi.fn()
    renderModal(undefined, onClose)
    fireEvent.change(
      screen.getByRole("textbox", { name: i18n.t("todos.fieldText") }),
      { target: { value: "  Order cables  " } },
    )
    fireEvent.click(screen.getByRole("button", { name: i18n.t("common.save") }))
    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(body).toEqual({
      text: "Order cables",
      villaId: null,
      dueDate: null,
      priority: "MEDIUM",
    })
  })

  it("sends only what changed when editing, with the version it read", async () => {
    setAccessToken("seed-token")
    villaOptions()
    let body: unknown
    let ifMatch: string | null = null
    server.use(
      http.patch("*/todos/t1", async ({ request }) => {
        body = await request.json()
        ifMatch = request.headers.get("If-Match")
        return HttpResponse.json({ data: { ...TODO, text: "Call again" } })
      }),
    )
    const onClose = vi.fn()
    renderModal(TODO, onClose)
    fireEvent.change(
      screen.getByRole("textbox", { name: i18n.t("todos.fieldText") }),
      { target: { value: "Call again" } },
    )
    fireEvent.click(screen.getByRole("button", { name: i18n.t("common.save") }))
    await waitFor(() => expect(onClose).toHaveBeenCalled())
    expect(body).toEqual({ text: "Call again" })
    expect(ifMatch).toContain("3")
  })
})
