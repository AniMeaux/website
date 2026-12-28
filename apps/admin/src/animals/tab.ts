import type { User } from "@animeaux/prisma"
import { UserGroup } from "@animeaux/prisma"

import {
  AnimalSearchParams,
  AnimalSortSearchParams,
  AnimalTab,
  AnimalTabSearchParams,
} from "#i/animals/search-params.js"
import { ACTIVE_ANIMAL_STATUS } from "#i/animals/status.js"
import { hasGroups } from "#i/users/groups.js"

export function canSeeMyAnimalsTab(currentUser: Pick<User, "groups">) {
  return hasGroups(currentUser, [UserGroup.ANIMAL_MANAGER])
}

/** Only managers have their own animals, others fall back to the active ones. */
export function getAnimalTab(
  searchParams: URLSearchParams,
  currentUser: Pick<User, "groups">,
) {
  const { tab } = AnimalTabSearchParams.parse(searchParams)

  return tab === AnimalTab.MINE && !canSeeMyAnimalsTab(currentUser)
    ? AnimalTab.ACTIVE
    : tab
}

/**
 * Keeps the sort and the filters, except the ones that make no sense in the
 * given tab. The page is not kept.
 */
export function createAnimalTabSearchParams(
  searchParams: URLSearchParams,
  tab: AnimalTab,
) {
  const to = AnimalSortSearchParams.copy(searchParams, new URLSearchParams())
  const filters = AnimalSearchParams.parse(searchParams)

  if (tab !== AnimalTab.ALL) {
    filters.adoptionDateEnd = undefined
    filters.adoptionDateStart = undefined
    filters.adoptionOptions = new Set()
    filters.statuses = new Set(
      ACTIVE_ANIMAL_STATUS.filter((status) => filters.statuses.has(status)),
    )
  }

  if (tab === AnimalTab.MINE) {
    filters.managersId = new Set()
  }

  AnimalSearchParams.set(to, filters)
  AnimalTabSearchParams.set(to, { tab })

  return to
}
