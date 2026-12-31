import { UserGroup } from "@animeaux/prisma/server"
import type { LoaderFunctionArgs } from "@remix-run/node"
import { json } from "@remix-run/node"

import { db } from "#i/core/db.server.js"
import { assertIsDefined } from "#i/core/is-defined.server.js"
import { prisma } from "#i/core/prisma.server.js"
import { notFound } from "#i/core/response.server.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import { applyAbsences } from "#i/foster-families/absences/absence.js"
import { getAvailabilitySelect } from "#i/foster-families/absences/db.server.js"

import { routeParamsSchema } from "./route-params.js"

export async function loader({ request, params }: LoaderFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
  ])

  const paramsResult = routeParamsSchema.safeParse(params)
  if (!paramsResult.success) {
    throw notFound()
  }

  const fosterFamily = await prisma.fosterFamily.findUnique({
    where: { id: paramsResult.data.id },
    select: {
      ...getAvailabilitySelect(),
      displayName: true,
      emergencies: true,
      exclusivityReason: true,
      _count: { select: { fosterAnimals: true } },
      id: true,
      isBanned: true,
    },
  })

  assertIsDefined(fosterFamily)

  return json({
    // The form edits its own availability, not the one during an absence.
    fosterFamily: {
      ...fosterFamily,
      absence: applyAbsences(fosterFamily).absence,
    },
  })
}
