import { cn } from "@animeaux/core"
import { FosterFamilyAvailability } from "@animeaux/prisma"
import type { Except } from "type-fest"

import { Icon } from "#i/generated/icon.js"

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
  className,
  ...props
}: Except<React.ComponentPropsWithoutRef<typeof Icon>, "href"> & {
  availability: FosterFamilyAvailability
}) {
  return (
    <Icon
      {...props}
      href="icon-status-solid"
      className={cn(ICON_CLASS_NAMES_BY_AVAILABILITY[availability], className)}
    />
  )
}

const ICON_CLASS_NAMES_BY_AVAILABILITY: Record<
  FosterFamilyAvailability,
  string
> = {
  [FosterFamilyAvailability.AVAILABLE]: cn("text-texte-succes"),
  [FosterFamilyAvailability.UNAVAILABLE]: cn("text-texte-danger"),
  [FosterFamilyAvailability.UNKNOWN]: cn("text-charte-marine"),
}
