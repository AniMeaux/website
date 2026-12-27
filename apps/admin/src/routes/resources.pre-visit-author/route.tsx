import { UserGroup } from "@animeaux/prisma"
import type { LoaderFunctionArgs } from "@remix-run/node"
import { json } from "@remix-run/node"

import { db } from "#i/core/db.server.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import { MAX_HIT_COUNT } from "#i/routes/resources.pre-visit-author/shared.js"
import { UserSearchParams } from "#i/users/search-params.js"

export type loader = typeof loader

export async function loader({ request }: LoaderFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
  ])

  const searchParams = UserSearchParams.parse(new URL(request.url).searchParams)

  return json({
    users: await db.user.fuzzySearch(searchParams.displayName, {
      where: { isDisabled: false },
      select: {
        displayName: true,
        groups: true,
        isDisabled: true,
      },
      take: MAX_HIT_COUNT,
    }),
  })
}
