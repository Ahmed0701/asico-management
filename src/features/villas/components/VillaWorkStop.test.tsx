import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import { I18nextProvider } from "react-i18next"
import { describe, expect, it, vi } from "vitest"
import i18n from "@/shared/i18n"
import VillaWorkStopBanner from "./VillaWorkStopBanner"
import VillaWorkStopDialog from "./VillaWorkStopDialog"

const workStop = {
  at: "2026-12-10T09:00:00.000Z",
  by: { id: "u1", name: "Mona Adel" },
  reason: "The owner has not paid the third payment",
}

describe("the stopped villa's banner", () => {
  it("says who stopped it and why, and starts it again for whoever may", () => {
    const onResume = vi.fn()
    render(
      <I18nextProvider i18n={i18n}>
        <VillaWorkStopBanner
          workStop={workStop}
          canStop
          pending={false}
          onResume={onResume}
        />
      </I18nextProvider>,
    )
    expect(
      screen.getByText(i18n.t("villas.workStop.title")),
    ).toBeInTheDocument()
    expect(screen.getByText(workStop.reason)).toBeInTheDocument()
    expect(screen.getByText(/Mona Adel/)).toBeInTheDocument()
    fireEvent.click(
      screen.getByRole("button", { name: i18n.t("villas.workStop.resume") }),
    )
    expect(onResume).toHaveBeenCalledOnce()
  })

  it("has no start button without villas:stop", () => {
    render(
      <I18nextProvider i18n={i18n}>
        <VillaWorkStopBanner
          workStop={{ ...workStop, by: null }}
          canStop={false}
          pending={false}
          onResume={() => {}}
        />
      </I18nextProvider>,
    )
    expect(
      screen.queryByRole("button", { name: i18n.t("villas.workStop.resume") }),
    ).toBeNull()
  })
})

describe("the stop work dialog", () => {
  it("asks for a reason, then stops the villa with it", async () => {
    const onConfirm = vi.fn().mockResolvedValue(undefined)
    render(
      <I18nextProvider i18n={i18n}>
        <VillaWorkStopDialog
          open
          villaNumber="V-12"
          pending={false}
          onClose={() => {}}
          onConfirm={onConfirm}
        />
      </I18nextProvider>,
    )
    const stop = screen.getByRole("button", {
      name: i18n.t("villas.workStop.stop"),
    })
    fireEvent.click(stop)
    expect(
      await screen.findByText(i18n.t("villas.workStop.reasonRequired")),
    ).toBeInTheDocument()
    expect(onConfirm).not.toHaveBeenCalled()

    fireEvent.change(screen.getByLabelText(i18n.t("villas.workStop.reason")), {
      target: { value: "  The owner has not paid  " },
    })
    fireEvent.click(stop)
    await waitFor(() =>
      expect(onConfirm).toHaveBeenCalledWith("The owner has not paid"),
    )
  })
})
