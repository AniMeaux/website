import { UserGroup } from "@animeaux/prisma/server"
import { safeParseRouteParam } from "@animeaux/zod-utils"
import type { LoaderFunctionArgs } from "@remix-run/node"
import { json } from "@remix-run/node"

import { Activity } from "#i/activity/db.server.js"
import { db } from "#i/core/db.server.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import { applyAbsences } from "#i/foster-families/absences/absence.js"
import { getAvailabilitySelect } from "#i/foster-families/absences/db.server.js"

import { routeParamsSchema } from "./route-params.js"

export async function loader({ request, params }: LoaderFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [UserGroup.ADMIN])

  const routeParams = safeParseRouteParam(routeParamsSchema, params)

  const activity = await Activity.findUnique(routeParams.id, {
    select: {
      createdAt: true,
      action: true,

      resource: true,
      resourceId: true,
      animal: {
        select: { id: true, name: true, alias: true, avatar: true },
      },
      fosterFamily: {
        select: {
          id: true,
          ...getAvailabilitySelect(),
          displayName: true,
        },
      },

      actorType: true,
      actorId: true,

      user: {
        select: { id: true, displayName: true, groups: true },
      },

      before: true,
      after: true,
    },
  })

  return json({
    activity: {
      ...activity,
      fosterFamily:
        activity.fosterFamily == null
          ? null
          : applyAbsences(activity.fosterFamily),
    },
  })
}
