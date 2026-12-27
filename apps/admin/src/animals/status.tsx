import { cn, orderEnumBy } from "@animeaux/core"
import { Status } from "@animeaux/prisma"
import { difference } from "es-toolkit/array"

import type { ChipColor } from "#i/core/data-display/chip.js"
import { Chip } from "#i/core/data-display/chip.js"
import { Icon } from "#i/generated/icon.js"

export const STATUS_TRANSLATION: Record<Status, string> = {
  [Status.ADOPTED]: "Adopté",
  [Status.DECEASED]: "Décédé",
  [Status.FREE]: "Libre",
  [Status.LOST]: "Perdu",
  [Status.OPEN_TO_ADOPTION]: "Adoptable",
  [Status.OPEN_TO_RESERVATION]: "Réservable",
  [Status.RESERVED]: "Réservé",
  [Status.RETIRED]: "Retraité",
  [Status.RETURNED]: "Restitué",
  [Status.UNAVAILABLE]: "Indisponible",
  [Status.TRANSFERRED]: "Transféré",
}

export const SORTED_STATUS = orderEnumBy(
  Object.values(Status),
  (status) => STATUS_TRANSLATION[status],
)

export const ACTIVE_ANIMAL_STATUS: Status[] = [
  Status.OPEN_TO_ADOPTION,
  Status.OPEN_TO_RESERVATION,
  Status.RESERVED,
  Status.RETIRED,
  Status.UNAVAILABLE,
]

export const NON_ACTIVE_ANIMAL_STATUS = difference(
  SORTED_STATUS,
  ACTIVE_ANIMAL_STATUS,
)

export function StatusBadge({
  status,
  className,
}: {
  status: Status
  className?: string
}) {
  return (
    <Chip
      variant="primary"
      color={STATUS_CHIP_COLOR[status]}
      className={className}
    >
      {STATUS_TRANSLATION[status]}
    </Chip>
  )
}

const STATUS_CHIP_COLOR: Record<Status, ChipColor> = {
  [Status.ADOPTED]: "green",
  [Status.DECEASED]: "black",
  [Status.FREE]: "black",
  [Status.LOST]: "red",
  [Status.OPEN_TO_ADOPTION]: "blue",
  [Status.OPEN_TO_RESERVATION]: "blue",
  [Status.RESERVED]: "yellow",
  [Status.RETIRED]: "black",
  [Status.RETURNED]: "black",
  [Status.UNAVAILABLE]: "red",
  [Status.TRANSFERRED]: "black",
}

export function StatusIcon({
  status,
  className,
}: {
  status: Status
  className?: string
}) {
  return (
    <Icon
      href="icon-status-solid"
      className={cn(
        className,
        CHIP_COLOR_STATUS_ICON_CLASS_NAMES[STATUS_CHIP_COLOR[status]],
      )}
    />
  )
}

const CHIP_COLOR_STATUS_ICON_CLASS_NAMES: Record<ChipColor, string> = {
  green: cn("text-texte-succes"),
  black: cn("text-charte-marine"),
  grey: cn("text-texte-secondaire"),
  red: cn("text-texte-danger"),
  blue: cn("text-texte-lien"),
  yellow: cn("text-statut-orange"),
  orange: cn("text-texte-alerte"),
}
