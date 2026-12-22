import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import { I18nextProvider } from "react-i18next"
import { MemoryRouter } from "react-router"
import { describe, expect, it } from "vitest"
import i18n from "@/shared/i18n"
import { meQueryKey } from "@/features/auth/api/auth.queries"
import ContractorsTable from "./ContractorsTable"

const xss = "<img src=x onerror=alert(1)>"

describe("ContractorsTable", () => {
  it("renders contractor names as literal text", () => {
    const qc = new QueryClient()
    qc.setQueryData(meQueryKey, {
      id: "u1",
      name: "Test",
      email: "t@e.com",
      role: "EMPLOYEE",
      isActive: true,
      createdAt: "2026-01-01T00:00:00.000Z",
      permissions: [],
    })
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <I18nextProvider i18n={i18n}>
            <ContractorsTable
              rows={[
                {
                  id: "c1",
                  version: 1,
                  name: xss,
                  phone: "+12345",
                  villaCount: 0,
                  status: "ACTIVE",
                  createdAt: "2026-01-01T00:00:00.000Z",
                  updatedAt: "2026-01-01T00:00:00.000Z",
                },
              ]}
              isLoading={false}
              nameSort="default"
              createdSort="none"
              onToggleNameSort={() => {}}
              onToggleCreatedSort={() => {}}
              canUpdate={false}
              canDelete={false}
              canSummary={false}
              onEdit={() => {}}
              onDelete={() => {}}
              deleteDisabled={() => false}
              deleteDisabledTitle={() => undefined}
            />
          </I18nextProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    )
    expect(document.querySelector("img")).toBeNull()
    // The list shows the first name: the first word, as plain text.
    expect(screen.getByText("<img")).toBeInTheDocument()
  })

  it("shows each contractor's Civil ID, or a dash when there is none", () => {
    const qc = new QueryClient()
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <I18nextProvider i18n={i18n}>
            <ContractorsTable
              rows={[
                {
                  id: "c1",
                  version: 1,
                  name: "Nile",
                  phone: "+12345",
                  civilId: "285010112345",
                  villaCount: 0,
                  status: "ACTIVE",
                  createdAt: "2026-01-01T00:00:00.000Z",
                  updatedAt: "2026-01-01T00:00:00.000Z",
                },
                {
                  id: "c2",
                  version: 1,
                  name: "Delta",
                  phone: "+12346",
                  civilId: null,
                  villaCount: 0,
                  status: "ACTIVE",
                  createdAt: "2026-01-01T00:00:00.000Z",
                  updatedAt: "2026-01-01T00:00:00.000Z",
                },
              ]}
              isLoading={false}
              nameSort="default"
              createdSort="none"
              onToggleNameSort={() => {}}
              onToggleCreatedSort={() => {}}
              canUpdate={false}
              canDelete={false}
              canSummary={false}
              onEdit={() => {}}
              onDelete={() => {}}
              deleteDisabled={() => false}
              deleteDisabledTitle={() => undefined}
            />
          </I18nextProvider>
        </MemoryRouter>
      </QueryClientProvider>,
    )
    expect(
      screen.getByRole("columnheader", { name: i18n.t("contractors.civilId") }),
    ).toBeInTheDocument()
    expect(screen.getByText("285010112345")).toBeInTheDocument()
    expect(screen.getAllByRole("row")[2]).toHaveTextContent("-")
  })
})
