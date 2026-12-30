import { UserGroup } from "@animeaux/prisma/server"
import type { LoaderFunctionArgs } from "@remix-run/node"
import { json } from "@remix-run/node"
import { promiseHash } from "remix-utils/promise"

import { Activity } from "#i/activity/db.server.js"
import { ActivitySearchParams } from "#i/activity/search-params.js"
import { db } from "#i/core/db.server.js"
import { prisma } from "#i/core/prisma.server.js"
import { PageSearchParams } from "#i/core/search-params.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import { applyAbsences } from "#i/foster-families/absences/absence.js"
import { getAvailabilitySelect } from "#i/foster-families/absences/db.server.js"

export async function loader({ request }: LoaderFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [UserGroup.ADMIN])

  const searchParams = new URL(request.url).searchParams

  const {
    users,
    activitySearch: { activities, totalCount },
  } = await promiseHash({
    users: prisma.user.findMany({
      where: { activities: { some: {} } },
      select: { id: true, displayName: true, groups: true },
      orderBy: { displayName: "asc" },
    }),

    activitySearch: Activity.findMany({
      searchParams: ActivitySearchParams.io.parse(searchParams),
      page: PageSearchParams.parse(searchParams).page,
      countPerPage: ACTIVITY_COUNT_PER_PAGE,
      select: {
        action: true,
        createdAt: true,
        id: true,
        resource: true,
        resourceId: true,
        actorType: true,
        actorId: true,
        user: { select: { id: true, displayName: true, groups: true } },
        animal: { select: { name: true, alias: true, avatar: true } },
        fosterFamily: {
          select: {
            ...getAvailabilitySelect(),
            displayName: true,
          },
        },
      },
    }),
  })

  const pageCount = Math.ceil(totalCount / ACTIVITY_COUNT_PER_PAGE)

  return json({
    users,
    activities: activities.map(({ fosterFamily, ...activity }) => ({
      ...activity,
      fosterFamily: fosterFamily == null ? null : applyAbsences(fosterFamily),
    })),
    totalCount,
    pageCount,
  })
}

const ACTIVITY_COUNT_PER_PAGE = 20
