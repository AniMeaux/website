import { FosterFamilyAvailability, UserGroup } from "@animeaux/prisma"
import type { LoaderFunctionArgs } from "@remix-run/node"
import { json } from "@remix-run/node"

import { db } from "#i/core/db.server.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import { applyAbsences } from "#i/foster-families/absences/absence.js"
import { getAvailabilitySelect } from "#i/foster-families/absences/db.server.js"
import { FosterFamilySearchParams } from "#i/foster-families/search-params.js"

export type loader = typeof loader

export async function loader({ request }: LoaderFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
  ])

  const searchParams = FosterFamilySearchParams.parse(
    new URL(request.url).searchParams,
  )

  const fosterFamilies = await db.fosterFamily.fuzzySearch(
    searchParams.displayName,
    {
      where: {
        // They only keep the animals they already host.
        availability: { not: FosterFamilyAvailability.EXCLUSIVE },
        isBanned: false,
        isArchived: false,
      },
      select: {
        ...getAvailabilitySelect(),
        city: true,
        displayName: true,
        isArchived: true,
        isBanned: true,
        zipCode: true,
      },
      // Use 5 instead of 6 to save space for the additional item.
      take: 5,
    },
  )

  return json({ fosterFamilies: fosterFamilies.map(applyAbsences) })
}
