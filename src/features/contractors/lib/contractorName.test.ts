import { describe, expect, it } from "vitest"
import { contractorFirstName } from "./contractorName"

describe("a contractor's first name", () => {
  it("is the first word of the name", () => {
    expect(contractorFirstName("محمد أحمد علي")).toBe("محمد")
    expect(contractorFirstName("  Ahmed   Sameh Ali ")).toBe("Ahmed")
    expect(contractorFirstName("Nile")).toBe("Nile")
  })

  it("keeps a compound first name together", () => {
    expect(contractorFirstName("عبد الله محمد")).toBe("عبد الله")
    expect(contractorFirstName("أبو بكر سالم")).toBe("أبو بكر")
    expect(contractorFirstName("Abdel Rahman Hassan")).toBe("Abdel Rahman")
    expect(contractorFirstName("عبد")).toBe("عبد")
  })

  it("is empty for no name", () => {
    expect(contractorFirstName("")).toBe("")
    expect(contractorFirstName(null)).toBe("")
    expect(contractorFirstName(undefined)).toBe("")
  })
})
