import type { FosterFamily } from "@animeaux/prisma"
import { FosterFamilyAvailability } from "@animeaux/prisma"

import { Chip } from "#i/core/data-display/chip.js"
import type { StatusColor } from "#i/core/data-display/status.js"
import { StatusDot } from "#i/core/data-display/status.js"

export const AVAILABILITY_TRANSLATION: Record<
  FosterFamilyAvailability,
  string
> = {
  [FosterFamilyAvailability.AVAILABLE]: "Disponible",
  [FosterFamilyAvailability.EXCLUSIVE]: "Exclusive",
  [FosterFamilyAvailability.UNAVAILABLE]: "Indisponible",
  [FosterFamilyAvailability.UNKNOWN]: "Inconnue",
}

export const SORTED_AVAILABILITIES = [
  FosterFamilyAvailability.UNKNOWN,
  FosterFamilyAvailability.AVAILABLE,
  FosterFamilyAvailability.EXCLUSIVE,
  FosterFamilyAvailability.UNAVAILABLE,
]

export function AvailabilityIcon({
  availability,
}: {
  availability: FosterFamilyAvailability
}) {
  return <StatusDot color={AVAILABILITY_COLOR[availability]} />
}

/** Shown in addition to the availability, told by `FosterFamilyAvatar`. */
export function FosterFamilyVisibilityChips({
  fosterFamily,
}: {
  fosterFamily: Pick<FosterFamily, "isArchived" | "isBanned">
}) {
  return (
    <>
      {fosterFamily.isArchived ? (
        <Chip
          variant="primary"
          color="grey"
          icon="icon-ban-solid"
          title="Archivée"
        />
      ) : null}

      {fosterFamily.isBanned ? (
        <Chip
          variant="primary"
          color="orange"
          icon="icon-ban-solid"
          title="Bannie"
        />
      ) : null}
    </>
  )
}

const AVAILABILITY_COLOR: Record<FosterFamilyAvailability, StatusColor> = {
  [FosterFamilyAvailability.AVAILABLE]: "green",
  [FosterFamilyAvailability.EXCLUSIVE]: "blue",
  [FosterFamilyAvailability.UNAVAILABLE]: "red",
  [FosterFamilyAvailability.UNKNOWN]: "grey",
}
