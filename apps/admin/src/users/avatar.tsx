import type { User } from "@animeaux/prisma"
import { UserGroup } from "@animeaux/prisma"
import invariant from "tiny-invariant"
import type { Except } from "type-fest"

import type { AvatarColor } from "#i/core/data-display/avatar.js"
import { Avatar } from "#i/core/data-display/avatar.js"
import { hasGroups } from "#i/users/groups.js"

export function UserAvatar({
  user,
  ...props
}: Except<
  React.ComponentPropsWithoutRef<typeof Avatar>,
  "children" | "color"
> & {
  user: Pick<User, "displayName" | "groups">
}) {
  const firstLetter = user.displayName[0]
  invariant(firstLetter != null, "A user must have a non empty display name")

  return (
    <Avatar {...props} color={getUserAvatarColor(user)}>
      {firstLetter.toUpperCase()}
    </Avatar>
  )
}

/**
 * Animal managers come first, even when they are also administrators: they are
 * the ones to identify quickly.
 */
export function getUserAvatarColor(user: Pick<User, "groups">): AvatarColor {
  if (hasGroups(user, [UserGroup.ANIMAL_MANAGER])) {
    return "yellow"
  }

  if (hasGroups(user, [UserGroup.ADMIN])) {
    return "blue"
  }

  return "gray"
}
