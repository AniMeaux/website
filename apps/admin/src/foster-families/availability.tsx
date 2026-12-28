import type { FosterFamily } from "@animeaux/prisma"
import { FosterFamilyAvailability } from "@animeaux/prisma"

import type { StatusColor } from "#i/core/data-display/status.js"
import { Status, StatusDot } from "#i/core/data-display/status.js"

export const AVAILABILITY_TRANSLATION: Record<
  FosterFamilyAvailability,
  string
> = {
  [FosterFamilyAvailability.AVAILABLE]: "Disponible",
  [FosterFamilyAvailability.UNAVAILABLE]: "Indisponible",
  [FosterFamilyAvailability.UNKNOWN]: "Inconnue",
}

export const SORTED_AVAILABILITIES = [
  FosterFamilyAvailability.UNKNOWN,
  FosterFamilyAvailability.AVAILABLE,
  FosterFamilyAvailability.UNAVAILABLE,
]

export function AvailabilityIcon({
  availability,
}: {
  availability: FosterFamilyAvailability
}) {
  return <StatusDot color={AVAILABILITY_COLOR[availability]} />
}

/**
 * Only for banned and archived foster families: the availability is already told
 * by the colour of `FosterFamilyAvatar`.
 */
export function FosterFamilyStatus({
  fosterFamily,
  className,
}: {
  fosterFamily: Pick<FosterFamily, "isArchived" | "isBanned">
  className?: string
}) {
  if (fosterFamily.isBanned) {
    return (
      <Status color="red" className={className}>
        Bannie
      </Status>
    )
  }

  if (fosterFamily.isArchived) {
    return (
      <Status color="grey" className={className}>
        Archivée
      </Status>
    )
  }

  return null
}

const AVAILABILITY_COLOR: Record<FosterFamilyAvailability, StatusColor> = {
  [FosterFamilyAvailability.AVAILABLE]: "green",
  [FosterFamilyAvailability.UNAVAILABLE]: "red",
  [FosterFamilyAvailability.UNKNOWN]: "grey",
}
