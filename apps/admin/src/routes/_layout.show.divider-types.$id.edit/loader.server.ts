import { UserGroup } from "@animeaux/prisma/server"
import { safeParseRouteParam } from "@animeaux/zod-utils"
import type { LoaderFunctionArgs } from "@remix-run/node"
import { json } from "@remix-run/node"

import { db } from "#i/core/db.server.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"

import { RouteParamsSchema } from "./route-params.js"

export async function loader({ request, params }: LoaderFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [UserGroup.ADMIN])

  const routeParams = safeParseRouteParam(RouteParamsSchema, params)

  const dividerType = await db.show.dividerType.findUniqueWithAvailability(
    routeParams.id,
    { select: { id: true, label: true, maxCount: true } },
  )

  return json({ dividerType })
}
