import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { I18nextProvider } from "react-i18next"
import { beforeEach, describe, expect, it, vi } from "vitest"
import i18n from "@/shared/i18n"
import { contractorFormSchema } from "@/features/contractors/schema"
import PaymentApplicationMenu from "./PaymentApplicationMenu"

const download = vi.hoisted(() => vi.fn())
vi.mock("@/shared/export/downloadExport", () => ({ downloadExport: download }))

beforeEach(async () => {
  download.mockReset()
  download.mockResolvedValue(undefined)
  await i18n.changeLanguage("en")
})

describe("PaymentApplicationMenu", () => {
  it("downloads the form as Excel or PDF, with the list's filters", async () => {
    render(
      <I18nextProvider i18n={i18n}>
        <PaymentApplicationMenu
          path="/monthly-progress/applications"
          query={{ owed: "true" }}
          filenameStem="payment-applications"
          label="Payment Applications"
        />
      </I18nextProvider>,
    )
    fireEvent.click(
      screen.getByRole("button", { name: "Payment Applications" }),
    )
    fireEvent.click(screen.getByRole("menuitem", { name: "PDF" }))
    await waitFor(() =>
      expect(download).toHaveBeenCalledWith({
        path: "/monthly-progress/applications",
        query: { owed: "true" },
        format: "pdf",
        filenameStem: "payment-applications",
      }),
    )
    fireEvent.click(
      screen.getByRole("button", { name: "Payment Applications" }),
    )
    fireEvent.click(screen.getByRole("menuitem", { name: "Excel" }))
    await waitFor(() =>
      expect(download).toHaveBeenLastCalledWith(
        expect.objectContaining({ format: "xlsx" }),
      ),
    )
  })
})

describe("the contractor's Civil ID", () => {
  const check = (civilId: string) =>
    contractorFormSchema.safeParse({
      name: "Nile",
      fullName: "",
      phone: "0100 123 4567",
      email: "",
      civilId,
    }).success

  it("is empty or exactly 12 digits", () => {
    expect(check("")).toBe(true)
    expect(check("288070905927")).toBe(true)
    expect(check("28807090592")).toBe(false)
    expect(check("2880709059271")).toBe(false)
    expect(check("28807090592a")).toBe(false)
  })
})

describe("the contractor's full name", () => {
  const check = (fullName: string) =>
    contractorFormSchema.safeParse({
      name: "Nile",
      fullName,
      phone: "0100 123 4567",
      email: "",
      civilId: "",
    }).success

  it("is optional and at most 200 characters", () => {
    expect(check("")).toBe(true)
    expect(check("Nile Builders General Contracting Co.")).toBe(true)
    expect(check("a".repeat(200))).toBe(true)
    expect(check("a".repeat(201))).toBe(false)
  })
})
