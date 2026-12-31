import type { FosterFamily } from "@animeaux/prisma"
import { FosterFamilyAvailability } from "@animeaux/prisma"
import type { Except } from "type-fest"

import type { AvatarColor } from "#i/core/data-display/avatar.js"
import { Avatar } from "#i/core/data-display/avatar.js"
import { AVAILABILITY_TRANSLATION } from "#i/foster-families/availability.js"
import { Icon } from "#i/generated/icon.js"

export function FosterFamilyAvatar({
  fosterFamily,
  ...props
}: Except<
  React.ComponentPropsWithoutRef<typeof Avatar>,
  "children" | "color"
> & {
  fosterFamily: Pick<FosterFamily, "availability">
}) {
  const label = `Disponibilité : ${AVAILABILITY_TRANSLATION[fosterFamily.availability].toLowerCase()}`

  return (
    <Avatar
      role="img"
      aria-label={label}
      title={label}
      {...props}
      color={AVATAR_COLOR_BY_AVAILABILITY[fosterFamily.availability]}
    >
      <Icon href="icon-house-solid" />
    </Avatar>
  )
}

export const AVATAR_COLOR_BY_AVAILABILITY: Record<
  FosterFamilyAvailability,
  AvatarColor
> = {
  [FosterFamilyAvailability.AVAILABLE]: "green",
  [FosterFamilyAvailability.EXCLUSIVE]: "blue",
  [FosterFamilyAvailability.UNAVAILABLE]: "red",
  [FosterFamilyAvailability.UNKNOWN]: "gray",
}
