import type { FosterFamily, Prisma } from "@animeaux/prisma/server"
import { FosterFamilyAvailability } from "@animeaux/prisma/server"

import { ActivityAction } from "#i/activity/action.js"
import { Activity } from "#i/activity/db.server.js"
import { ActivityResource } from "#i/activity/resource.js"

export class ExclusiveFosterFamilyError extends Error {}
export class ExclusiveWithoutAnimalError extends Error {}

/** An exclusive foster family only keeps the animals it already hosts. */
export async function assertAcceptsNewAnimal(
  prisma: Prisma.TransactionClient,
  fosterFamilyId: FosterFamily["id"],
) {
  const fosterFamily = await prisma.fosterFamily.findUnique({
    where: { id: fosterFamilyId },
    select: { availability: true },
  })

  if (fosterFamily?.availability === FosterFamilyAvailability.EXCLUSIVE) {
    throw new ExclusiveFosterFamilyError()
  }
}

/**
 * Archives the foster family if it's exclusive and its last animal just left.
 *
 * Its exclusivity ends too: if it's unarchived, it's because it changed its
 * mind.
 */
export async function archiveIfReleased(
  prisma: Prisma.TransactionClient,
  fosterFamilyId: FosterFamily["id"],
  currentUser: { id: string },
) {
  const currentFosterFamily = await prisma.fosterFamily.findFirst({
    where: {
      id: fosterFamilyId,
      availability: FosterFamilyAvailability.EXCLUSIVE,
      fosterAnimals: { none: {} },
    },
  })

  if (currentFosterFamily == null) {
    return
  }

  const newFosterFamily = await prisma.fosterFamily.update({
    where: { id: fosterFamilyId },
    data: {
      availability: FosterFamilyAvailability.UNAVAILABLE,
      availabilityExpirationDate: null,
      exclusivityReason: null,
      isArchived: true,
    },
  })

  await Activity.create({
    currentUser,
    action: ActivityAction.Enum.UPDATE,
    resource: ActivityResource.Enum.FOSTER_FAMILY,
    resourceId: fosterFamilyId,
    before: currentFosterFamily,
    after: newFosterFamily,
  })
}
