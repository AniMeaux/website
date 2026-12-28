import { orderEnumBy } from "@animeaux/core"
import { Status } from "@animeaux/prisma"
import { difference } from "es-toolkit/array"

import type { ChipColor } from "#i/core/data-display/chip.js"
import { Chip } from "#i/core/data-display/chip.js"
import type { StatusColor } from "#i/core/data-display/status.js"
import {
  Status as StatusLabel,
  StatusDot,
} from "#i/core/data-display/status.js"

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
    <StatusLabel color={STATUS_COLOR[status]} className={className}>
      {STATUS_TRANSLATION[status]}
    </StatusLabel>
  )
}

/** Filled version of `StatusBadge`, to stay readable on top of a picture. */
export function StatusChip({ status }: { status: Status }) {
  return (
    <Chip variant="primary" color={STATUS_CHIP_COLOR[status]}>
      {STATUS_TRANSLATION[status]}
    </Chip>
  )
}

export function StatusIcon({ status }: { status: Status }) {
  return <StatusDot color={STATUS_COLOR[status]} />
}

const STATUS_COLOR: Record<Status, StatusColor> = {
  [Status.ADOPTED]: "green",
  [Status.DECEASED]: "navy",
  [Status.FREE]: "grey",
  [Status.LOST]: "red",
  [Status.OPEN_TO_ADOPTION]: "blue",
  [Status.OPEN_TO_RESERVATION]: "blue-light",
  [Status.RESERVED]: "orange",
  [Status.RETIRED]: "grey",
  [Status.RETURNED]: "grey",
  [Status.TRANSFERRED]: "grey",
  [Status.UNAVAILABLE]: "red",
}

const STATUS_CHIP_COLOR: Record<Status, ChipColor> = {
  [Status.ADOPTED]: "green",
  [Status.DECEASED]: "black",
  [Status.FREE]: "grey",
  [Status.LOST]: "red",
  [Status.OPEN_TO_ADOPTION]: "blue",
  [Status.OPEN_TO_RESERVATION]: "blue-light",
  [Status.RESERVED]: "yellow",
  [Status.RETIRED]: "grey",
  [Status.RETURNED]: "grey",
  [Status.TRANSFERRED]: "grey",
  [Status.UNAVAILABLE]: "red",
}
