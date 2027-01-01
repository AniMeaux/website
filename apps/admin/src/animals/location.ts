import type { Prisma, User } from "@animeaux/prisma"
import { Status, UserGroup } from "@animeaux/prisma"

import { hasGroups } from "#i/users/groups.js"

/**
 * Volunteers can't know where free cats live. They are often released where
 * they were picked up, so this applies to both locations.
 */
export function canSeeFreeAnimalLocation(currentUser: Pick<User, "groups">) {
  return hasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
    UserGroup.VETERINARIAN,
  ])
}

export const NOT_FREE_ANIMAL_WHERE = {
  status: { not: Status.FREE },
} satisfies Prisma.AnimalWhereInput

/** Returns `null` when the user can't know the pick-up location. */
export function getVisiblePickUpLocation(
  animal: { pickUpLocation: null | string; status: Status },
  currentUser: Pick<User, "groups">,
) {
  return animal.status === Status.FREE && !canSeeFreeAnimalLocation(currentUser)
    ? null
    : animal.pickUpLocation
}
