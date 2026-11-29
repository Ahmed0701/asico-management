import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { render, screen } from "@testing-library/react"
import { I18nextProvider } from "react-i18next"
import { MemoryRouter } from "react-router"
import { beforeEach, describe, expect, it, vi } from "vitest"
import i18n from "@/shared/i18n"
import type { StoreVillaValue } from "../api"
import VillaStorePanel from "./VillaStorePanel"

const http = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  patch: vi.fn(),
  delete: vi.fn(),
}))
vi.mock("@/shared/api/client", async (importActual) => ({
  ...(await importActual<typeof import("@/shared/api/client")>()),
  api: http,
}))
vi.mock("@/features/auth/api", async (importActual) => ({
  ...(await importActual<typeof import("@/features/auth/api")>()),
  usePermissions: () => ({ can: () => false }),
}))

function renderPanel(value: StoreVillaValue) {
  http.get.mockImplementation((url: string) => {
    if (url === "/store/villas/v1/value")
      return Promise.resolve({ data: { data: value } })
    return Promise.resolve({
      data: {
        data: [],
        meta: { page: 1, limit: 200, total: 0, totalPages: 0 },
      },
    })
  })
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  render(
    <QueryClientProvider client={client}>
      <I18nextProvider i18n={i18n}>
        <MemoryRouter>
          <VillaStorePanel villaId="v1" />
        </MemoryRouter>
      </I18nextProvider>
    </QueryClientProvider>,
  )
}

beforeEach(async () => {
  vi.clearAllMocks()
  await i18n.changeLanguage("en")
})

describe("VillaStorePanel", () => {
  it("shows the value of what the store issued to the villa", async () => {
    renderPanel({ valueMinor: 42500, unpriced: 0 })

    const value = await screen.findByTestId("villa-store-value")
    expect(value.textContent).toMatch(/Issued to this villa: .*42\.500/)
    expect(value.textContent).not.toMatch(/without a price/)
  })

  it("says how many of the issues had no price", async () => {
    renderPanel({ valueMinor: 0, unpriced: 2 })

    const value = await screen.findByTestId("villa-store-value")
    expect(value.textContent).toMatch(/\(2 issues without a price\)/)
  })
})
