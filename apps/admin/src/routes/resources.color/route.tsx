import { UserGroup } from "@animeaux/prisma"
import type { LoaderFunctionArgs } from "@remix-run/node"
import { json } from "@remix-run/node"

import { ColorSearchParams } from "#i/colors/search-params.js"
import { db } from "#i/core/db.server.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"

export type loader = typeof loader

export async function loader({ request }: LoaderFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
  ])

  const searchParams = ColorSearchParams.parse(
    new URL(request.url).searchParams,
  )

  return json({
    colors: await db.color.fuzzySearch(searchParams.name, {
      select: {
        mainShade: true,
        markShade: true,
        name: true,
        pattern: true,
      },
    }),
  })
}
