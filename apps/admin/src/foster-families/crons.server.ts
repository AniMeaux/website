import type { Prisma, PrismaClient } from "@animeaux/prisma/server"
import {
  FosterFamilyAnswer,
  FosterFamilyAvailability,
} from "@animeaux/prisma/server"
import { DateTime } from "luxon"

import { ActivityAction } from "#i/activity/action.js"
import { Activity } from "#i/activity/db.server.js"
import { ActivityResource } from "#i/activity/resource.js"
import type { CronDefinition } from "#i/core/crons/shared.server.js"
import { prisma } from "#i/core/prisma.server.js"
import { isYoungChildBirthYear } from "#i/foster-families/young-children.js"

export const ExpireFosterFamilyAvailabilityCron: CronDefinition = {
  name: "Expire foster family availability",

  pattern: "@daily",

  async fn() {
    const today = DateTime.now().startOf("day").toJSDate()

    const count = await prisma.$transaction(async (prisma) => {
      const fosterFamilies = await prisma.fosterFamily.findMany({
        where: {
          availability: {
            in: [
              FosterFamilyAvailability.AVAILABLE,
              FosterFamilyAvailability.UNAVAILABLE,
            ],
          },
          availabilityExpirationDate: { lt: today },
        },
        select: fosterFamilySelect,
      })

      await Promise.allSettled(
        fosterFamilies.map((fosterFamily) =>
          toggleAvailability(prisma, fosterFamily),
        ),
      )

      return fosterFamilies.length
    })

    console.log("Updated availability of", count, "foster families")
  },
}

const fosterFamilySelect = {
  id: true,
  updatedAt: true,
  availability: true,
  availabilityExpirationDate: true,
} satisfies Prisma.FosterFamilySelect

async function toggleAvailability(
  prisma: Pick<PrismaClient, "fosterFamily">,
  currentFosterFamily: Prisma.FosterFamilyGetPayload<{
    select: typeof fosterFamilySelect
  }>,
) {
  const newFosterFamily = await prisma.fosterFamily.update({
    where: { id: currentFosterFamily.id },
    data: {
      availability:
        currentFosterFamily.availability === FosterFamilyAvailability.AVAILABLE
          ? FosterFamilyAvailability.UNAVAILABLE
          : FosterFamilyAvailability.AVAILABLE,

      availabilityExpirationDate: null,
    },
    select: fosterFamilySelect,
  })

  await Activity.create({
    cronId: "foster-family-availability",
    action: ActivityAction.Enum.UPDATE,
    resource: ActivityResource.Enum.FOSTER_FAMILY,
    resourceId: currentFosterFamily.id,
    before: currentFosterFamily,
    after: newFosterFamily,
  })
}

export const RemoveGrownUpChildrenCron: CronDefinition = {
  name: "Remove grown-up children of foster families",

  pattern: "@daily",

  async fn() {
    const fosterFamilies = await prisma.fosterFamily.findMany({
      where: { youngChildrenBirthYears: { isEmpty: false } },
      select: youngChildrenSelect,
    })

    const outdatedFosterFamilies = fosterFamilies.filter(
      (fosterFamily) =>
        !fosterFamily.youngChildrenBirthYears.every(isYoungChildBirthYear),
    )

    const results = await Promise.allSettled(
      outdatedFosterFamilies.map(removeGrownUpChildren),
    )

    const count = results.filter(
      (result) => result.status === "fulfilled",
    ).length

    console.log("Removed grown-up children of", count, "foster families")

    results.forEach((result) => {
      if (result.status === "rejected") {
        console.error("Could not remove grown-up children:", result.reason)
      }
    })
  },
}

const youngChildrenSelect = {
  id: true,
  updatedAt: true,
  hasYoungChildren: true,
  youngChildrenBirthYears: true,
} satisfies Prisma.FosterFamilySelect

async function removeGrownUpChildren(
  currentFosterFamily: Prisma.FosterFamilyGetPayload<{
    select: typeof youngChildrenSelect
  }>,
) {
  const youngChildrenBirthYears =
    currentFosterFamily.youngChildrenBirthYears.filter(isYoungChildBirthYear)

  const newFosterFamily = await prisma.fosterFamily.update({
    where: { id: currentFosterFamily.id },
    data: {
      hasYoungChildren:
        youngChildrenBirthYears.length === 0
          ? FosterFamilyAnswer.NO
          : FosterFamilyAnswer.YES,

      youngChildrenBirthYears,
    },
    select: youngChildrenSelect,
  })

  await Activity.create({
    cronId: "foster-family-young-children",
    action: ActivityAction.Enum.UPDATE,
    resource: ActivityResource.Enum.FOSTER_FAMILY,
    resourceId: currentFosterFamily.id,
    before: currentFosterFamily,
    after: newFosterFamily,
  })
}
