import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { fireEvent, render, screen } from "@testing-library/react"
import { I18nextProvider } from "react-i18next"
import { MemoryRouter, Route, Routes, useLocation } from "react-router"
import { describe, expect, it } from "vitest"
import i18n from "@/shared/i18n"
import { meQueryKey } from "@/features/auth/api/auth.queries"
import CommandPalette from "./CommandPalette"

function Where() {
  return <p data-testid="where">{useLocation().pathname}</p>
}

function renderPalette(role: "ADMIN" | "EMPLOYEE", permissions: string[] = []) {
  const qc = new QueryClient()
  qc.setQueryData(meQueryKey, {
    id: "u1",
    name: "Test",
    email: "t@e.com",
    role,
    isActive: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    permissions,
  })
  render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={["/"]}>
        <I18nextProvider i18n={i18n}>
          <CommandPalette />
          <Routes>
            <Route path="*" element={<Where />} />
          </Routes>
        </I18nextProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe("the page search", () => {
  it("opens with Ctrl+K, finds a page by its name and opens it with Enter", () => {
    renderPalette("ADMIN")
    expect(screen.queryByRole("dialog")).toBeNull()

    fireEvent.keyDown(document, { key: "k", ctrlKey: true })
    expect(screen.getByRole("dialog")).toBeInTheDocument()

    const box = screen.getByRole("combobox")
    fireEvent.change(box, { target: { value: i18n.t("nav.contractors") } })
    const options = screen.getAllByRole("option")
    expect(options[0]).toHaveTextContent(i18n.t("nav.contractors"))

    fireEvent.keyDown(box, { key: "Enter" })
    expect(screen.queryByRole("dialog")).toBeNull()
    expect(screen.getByTestId("where")).toHaveTextContent("/contractors")
  })

  it("lists only the pages the user may open, and says so when nothing matches", () => {
    renderPalette("EMPLOYEE", ["villas:read"])
    fireEvent.click(
      screen.getByRole("button", { name: i18n.t("header.searchPages") }),
    )
    const labels = screen.getAllByRole("option").map((o) => o.textContent ?? "")
    expect(labels.some((text) => text.includes(i18n.t("nav.users")))).toBe(
      false,
    )
    expect(labels.some((text) => text.includes(i18n.t("nav.villas")))).toBe(
      true,
    )

    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "zzzz" },
    })
    expect(screen.getByText(i18n.t("header.searchEmpty"))).toBeInTheDocument()

    fireEvent.keyDown(screen.getByRole("combobox"), { key: "Escape" })
    expect(screen.queryByRole("dialog")).toBeNull()
  })
})
