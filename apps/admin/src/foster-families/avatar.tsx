import type { FosterFamily } from "@animeaux/prisma"
import { FosterFamilyAvailability } from "@animeaux/prisma"
import type { Except } from "type-fest"

import type { AvatarColor } from "#i/core/data-display/avatar.js"
import { Avatar } from "#i/core/data-display/avatar.js"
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
  return (
    <Avatar {...props} color={getFosterFamilyAvatarColor(fosterFamily)}>
      <Icon href="icon-house-solid" />
    </Avatar>
  )
}

/** Same meaning as the dot of `FosterFamilyStatus`. */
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

const COLOR_BY_AVAILABILITY: Record<FosterFamilyAvailability, AvatarColor> = {
  [FosterFamilyAvailability.AVAILABLE]: "green",
  [FosterFamilyAvailability.UNAVAILABLE]: "red",
  [FosterFamilyAvailability.UNKNOWN]: "gray",
}
