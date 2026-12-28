import type { Except } from "type-fest"

import type { AvatarColor } from "#i/core/data-display/avatar.js"
import { Avatar } from "#i/core/data-display/avatar.js"
import { Icon } from "#i/generated/icon.js"

export function FosterFamilyAvatar(
  props: Except<
    React.ComponentPropsWithoutRef<typeof Avatar>,
    "children" | "color"
  >,
) {
  return (
    <Avatar {...props} color={FOSTER_FAMILY_AVATAR_COLOR}>
      <Icon href="icon-house-solid" />
    </Avatar>
  )
}

/**
 * Same colour for every foster family, and not one used by their statuses:
 * the availability is only told by `FosterFamilyStatus`.
 */
export const FOSTER_FAMILY_AVATAR_COLOR: AvatarColor = "blue"
