import type { FactoryType } from "@/features/materials/api"
import type { PaginatedMeta } from "@/shared/api/types"

/** Who supplies a villa's finishing fittings. */
export const FINISHING_FITTINGS = ["BY_OWNER", "BY_COMPANY"] as const
export type FinishingFittings = typeof FINISHING_FITTINGS[number]

export type AssignedFactory = {
  id: string
  name: string
}

export type VendorVilla = {
  id: string
  villaNumber: string
  location: string
}

/** A villa and the factories assigned to supply it; null while none. `version` is the villa's, for If-Match. */
export type VillaVendors = {
  villa: VendorVilla
  switchgear: AssignedFactory | null
  cable: AssignedFactory | null
  /** Who supplies the finishing fittings; null while not chosen. */
  finishingFittings: FinishingFittings | null
  version: number
  /** When the villa was added to the Vendors list; null while it is not on it. */
  listedAt: string | null
}

/** A villa not on the Vendors list yet, that can be added. */
export type AvailableVendorVilla = {
  id: string
  villaNumber: string
}

export type VillaVendorsSummary = {
  villaCount: number
  withSwitchgear: number
  withCable: number
  fittingsByOwner: number
  fittingsByCompany: number
  withNone: number
}

export type VillaVendorsParams = {
  page: number
  limit: number
  search?: string
  factoryId?: string
  /** The villas with no factory of that type assigned yet. */
  missing?: FactoryType
  /** The villas whose finishing fittings are by the owner, by the company, or not chosen yet. */
  fittings?: FinishingFittings | "NONE"
  sort?: string
}

export type VillaVendorsResponse = {
  data: VillaVendors[]
  meta: PaginatedMeta
  summary: VillaVendorsSummary
}

/** What an assignment changes; null takes the factory off the villa. */
export type VillaVendorsInput = {
  switchgearFactoryId?: string | null
  cableFactoryId?: string | null
  finishingFittings?: FinishingFittings | null
}
