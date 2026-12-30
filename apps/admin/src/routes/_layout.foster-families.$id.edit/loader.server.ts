import { UserGroup } from "@animeaux/prisma/server"
import type { LoaderFunctionArgs } from "@remix-run/node"
import { json } from "@remix-run/node"

import { db } from "#i/core/db.server.js"
import { assertIsDefined } from "#i/core/is-defined.server.js"
import { prisma } from "#i/core/prisma.server.js"
import { notFound } from "#i/core/response.server.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import { FAMILY_ANIMALS_ARGS } from "#i/foster-families/db.server.js"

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
      address: true,
      agesToHost: true,
      careToProvide: true,
      durationsToHost: true,
      gendersToHost: true,
      hasBalcony: true,
      hasFamilyAnimals: true,
      hasSecuredWindows: true,
      hasSupplyAccess: true,
      hasVehicle: true,
      hasVetAccess: true,
      hasChildren: true,
      temperamentsToHost: true,
      type: true,
      childrenBirthYears: true,
      surface: true,
      familyAnimals: FAMILY_ANIMALS_ARGS,
      emergencies: true,
      availability: true,
      availabilityExpirationDate: true,
      exclusivityReason: true,
      _count: { select: { fosterAnimals: true } },
      city: true,
      comments: true,
      displayName: true,
      email: true,
      garden: true,
      housing: true,
      isArchived: true,
      isBanned: true,
      phone: true,
      preVisitDate: true,
      preVisitExternalName: true,
      preVisitType: true,
      preVisitUser: { select: { id: true, displayName: true } },
      speciesAlreadyPresent: true,
      speciesToHost: true,
      zipCode: true,
    },
  })

  assertIsDefined(fosterFamily)

  return json({ fosterFamily })
}
