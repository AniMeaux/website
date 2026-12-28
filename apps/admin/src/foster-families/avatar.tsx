import type { FosterFamily } from "@animeaux/prisma"
import { FosterFamilyAvailability } from "@animeaux/prisma"
import type { Except } from "type-fest"

import type { AvatarColor } from "#i/core/data-display/avatar.js"
import { Avatar } from "#i/core/data-display/avatar.js"
import { AVAILABILITY_TRANSLATION } from "#i/foster-families/availability.js"
import { Icon } from "#i/generated/icon.js"

type AvatarFosterFamily = Pick<FosterFamily, "availability"> &
  Partial<Pick<FosterFamily, "isArchived" | "isBanned">>

export function FosterFamilyAvatar({
  fosterFamily,
  ...props
}: Except<
  React.ComponentPropsWithoutRef<typeof Avatar>,
  "children" | "color"
> & {
  fosterFamily: AvatarFosterFamily
}) {
  const label = getLabel(fosterFamily)

  return (
    <Avatar
      role="img"
      aria-label={label}
      title={label}
      {...props}
      color={getFosterFamilyAvatarColor(fosterFamily)}
    >
      <Icon href="icon-house-solid" />
    </Avatar>
  )
}

export function getFosterFamilyAvatarColor({
  availability,
  isArchived = false,
  isBanned = false,
}: AvatarFosterFamily): AvatarColor {
  if (isBanned) {
    return "red"
  }

  if (isArchived) {
    return "gray"
  }

  return COLOR_BY_AVAILABILITY[availability]
}

function getLabel({
  availability,
  isArchived = false,
  isBanned = false,
}: AvatarFosterFamily) {
  if (isBanned) {
    return "Bannie"
  }

  if (isArchived) {
    return "Archivée"
  }

  return `Disponibilité : ${AVAILABILITY_TRANSLATION[availability].toLowerCase()}`
}

const COLOR_BY_AVAILABILITY: Record<FosterFamilyAvailability, AvatarColor> = {
  [FosterFamilyAvailability.AVAILABLE]: "green",
  [FosterFamilyAvailability.UNAVAILABLE]: "red",
  [FosterFamilyAvailability.UNKNOWN]: "gray",
}
