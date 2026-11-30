import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react"
import { I18nextProvider } from "react-i18next"
import { beforeEach, describe, expect, it, vi } from "vitest"
import i18n from "@/shared/i18n"
import type { VillaNote } from "../api"
import VillaImportantNotesCard from "./VillaImportantNotesCard"

const note = (id: string, text: string): VillaNote => ({
  id,
  villaId: "v1",
  text,
  createdBy: { id: "u1", name: "Mona Hassan" },
  createdAt: "2026-11-19T08:00:00.000Z",
  updatedAt: "2026-11-19T08:00:00.000Z",
})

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

function renderCard(canEdit: boolean, notes: VillaNote[]) {
  http.get.mockResolvedValue({ data: { data: notes } })
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <I18nextProvider i18n={i18n}>
        <VillaImportantNotesCard villaId="v1" canEdit={canEdit} />
      </I18nextProvider>
    </QueryClientProvider>,
  )
}

beforeEach(async () => {
  vi.clearAllMocks()
  await i18n.changeLanguage("en")
})

describe("VillaImportantNotesCard", () => {
  it("shows the villa's notes, open, with who added them", async () => {
    renderCard(false, [note("n1", "Owner travels in May")])

    expect(await screen.findByText("Owner travels in May")).toBeInTheDocument()
    expect(http.get).toHaveBeenCalledWith("/villas/v1/notes")
    expect(screen.getByText(/Mona Hassan/)).toBeInTheDocument()
    expect(screen.getByText("1 note")).toBeInTheDocument()
    // Without villas:update: no form, no edit or delete.
    expect(screen.queryByTestId("villa-note-form")).not.toBeInTheDocument()
    expect(screen.queryByLabelText("Delete note")).not.toBeInTheDocument()
  })

  it("says when there are none", async () => {
    renderCard(true, [])
    expect(
      await screen.findByText("No important notes yet."),
    ).toBeInTheDocument()
  })

  it("adds a note, trimmed, and puts it first", async () => {
    renderCard(true, [note("n1", "Old note")])
    await screen.findByText("Old note")
    http.post.mockResolvedValue({ data: { data: note("n2", "Call first") } })

    fireEvent.change(screen.getByLabelText("New note"), {
      target: { value: "  Call first  " },
    })
    fireEvent.click(screen.getByRole("button", { name: "Add note" }))

    await waitFor(() =>
      expect(http.post).toHaveBeenCalledWith(
        "/villas/v1/notes",
        { text: "Call first" },
        expect.anything(),
      ),
    )
    const items = await screen.findAllByRole("listitem")
    expect(within(items[0]!).getByText("Call first")).toBeInTheDocument()
  })

  it("refuses an empty note without sending it", async () => {
    renderCard(true, [])
    await screen.findByText("No important notes yet.")
    fireEvent.click(screen.getByRole("button", { name: "Add note" }))
    expect(await screen.findByRole("alert")).toBeInTheDocument()
    expect(http.post).not.toHaveBeenCalled()
  })

  it("edits a note in the form, and deletes one after asking", async () => {
    renderCard(true, [note("n1", "Gate code 1234")])
    await screen.findByText("Gate code 1234")
    http.patch.mockResolvedValue({
      data: {
        data: {
          ...note("n1", "Gate code 5678"),
          updatedAt: "2026-11-20T08:00:00.000Z",
        },
      },
    })

    fireEvent.click(screen.getByLabelText("Edit note"))
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Gate code 5678" },
    })
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }))
    await waitFor(() =>
      expect(http.patch).toHaveBeenCalledWith("/villa-notes/n1", {
        text: "Gate code 5678",
      }),
    )
    expect(await screen.findByText("Gate code 5678")).toBeInTheDocument()
    expect(screen.getByText(/edited/)).toBeInTheDocument()

    http.delete.mockResolvedValue({})
    fireEvent.click(screen.getByLabelText("Delete note"))
    fireEvent.click(await screen.findByRole("button", { name: "Delete" }))
    await waitFor(() =>
      expect(http.delete).toHaveBeenCalledWith("/villa-notes/n1"),
    )
    expect(
      await screen.findByText("No important notes yet."),
    ).toBeInTheDocument()
  })
})
