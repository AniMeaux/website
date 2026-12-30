import type {
  FosterFamily,
  FosterFamilyAbsence,
  Prisma,
} from "@animeaux/prisma/server"
import { FosterFamilyAvailability } from "@animeaux/prisma/server"
import { DateTime } from "luxon"

import { ActivityAction } from "#i/activity/action.js"
import { Activity } from "#i/activity/db.server.js"
import { ABSENCE_KEY } from "#i/activity/history/fields.js"
import { ActivityResource } from "#i/activity/resource.js"
import { NotFoundError } from "#i/core/errors.server.js"
import { prisma } from "#i/core/prisma.server.js"
import { formatAbsence } from "#i/foster-families/absences/absence.js"

type AbsenceData = Pick<FosterFamilyAbsence, "endDate" | "startDate">

export class InvalidAbsenceError extends Error {
  constructor(
    readonly key: keyof AbsenceData,
    message: string,
  ) {
    super(message)
  }
}

/** Everything `applyAbsences` needs. */
export function getAvailabilitySelect() {
  return {
    absences: {
      where: { endDate: { gte: getStartOfToday() } },
      orderBy: { startDate: "asc" },
      select: { endDate: true, id: true, startDate: true },
    },
    availability: true,
    availabilityExpirationDate: true,
  } satisfies Prisma.FosterFamilySelect
}

/** Same rules as `applyAbsences`. */
export function createAvailabilityWhere(
  availability: FosterFamilyAvailability,
): Prisma.FosterFamilyWhereInput {
  const isCurrent = {
    startDate: { lte: DateTime.now().endOf("day").toJSDate() },
    endDate: { gte: getStartOfToday() },
  } satisfies Prisma.FosterFamilyAbsenceWhereInput

  return availability === FosterFamilyAvailability.UNAVAILABLE
    ? { OR: [{ availability }, { absences: { some: isCurrent } }] }
    : { availability, absences: { none: isCurrent } }
}

export class FosterFamilyAbsenceDbDelegate {
  async create(
    fosterFamilyId: FosterFamily["id"],
    data: AbsenceData,
    currentUser: { id: string },
  ) {
    await prisma.$transaction(async (prisma) => {
      await validate(prisma, fosterFamilyId, data)
      await prisma.fosterFamilyAbsence.create({
        data: { ...data, fosterFamilyId },
      })
    })

    await createActivity(fosterFamilyId, null, data, currentUser)
  }

  async update(
    fosterFamilyId: FosterFamily["id"],
    id: FosterFamilyAbsence["id"],
    data: AbsenceData,
    currentUser: { id: string },
  ) {
    const currentAbsence = await prisma.$transaction(async (prisma) => {
      const currentAbsence = await findAbsence(prisma, fosterFamilyId, id)
      await validate(prisma, fosterFamilyId, data, id)
      await prisma.fosterFamilyAbsence.update({ where: { id }, data })
      return currentAbsence
    })

    await createActivity(fosterFamilyId, currentAbsence, data, currentUser)
  }

  async delete(
    fosterFamilyId: FosterFamily["id"],
    id: FosterFamilyAbsence["id"],
    currentUser: { id: string },
  ) {
    const currentAbsence = await prisma.$transaction(async (prisma) => {
      const currentAbsence = await findAbsence(prisma, fosterFamilyId, id)
      await prisma.fosterFamilyAbsence.delete({ where: { id } })
      return currentAbsence
    })

    await createActivity(fosterFamilyId, currentAbsence, null, currentUser)
  }
}

function getStartOfToday() {
  return DateTime.now().startOf("day").toJSDate()
}

async function findAbsence(
  prisma: Prisma.TransactionClient,
  fosterFamilyId: FosterFamily["id"],
  id: FosterFamilyAbsence["id"],
) {
  const absence = await prisma.fosterFamilyAbsence.findFirst({
    where: { id, fosterFamilyId },
  })

  if (absence == null) {
    throw new NotFoundError()
  }

  return absence
}

async function validate(
  prisma: Prisma.TransactionClient,
  fosterFamilyId: FosterFamily["id"],
  { endDate, startDate }: AbsenceData,
  /** The absence being updated must not be compared with itself. */
  ignoredId?: FosterFamilyAbsence["id"],
) {
  const fosterFamily = await prisma.fosterFamily.findUnique({
    where: { id: fosterFamilyId },
    select: { id: true },
  })

  if (fosterFamily == null) {
    throw new NotFoundError()
  }

  if (endDate < startDate) {
    throw new InvalidAbsenceError(
      "endDate",
      "La fin ne peut pas être avant le début",
    )
  }

  if (endDate < getStartOfToday()) {
    throw new InvalidAbsenceError("endDate", "Cette absence est déjà terminée")
  }

  const overlappingAbsence = await prisma.fosterFamilyAbsence.findFirst({
    where: {
      fosterFamilyId,
      id: { not: ignoredId },
      startDate: { lte: endDate },
      endDate: { gte: startDate },
    },
    orderBy: { startDate: "asc" },
  })

  if (overlappingAbsence != null) {
    throw new InvalidAbsenceError(
      "startDate",
      `Une absence est déjà prévue ${formatAbsence(serialize(overlappingAbsence))}`,
    )
  }
}

/** Absences are part of the history of the foster family. */
async function createActivity(
  fosterFamilyId: FosterFamily["id"],
  before: null | AbsenceData,
  after: null | AbsenceData,
  currentUser: { id: string },
) {
  await Activity.create({
    currentUser,
    action: ActivityAction.Enum.UPDATE,
    resource: ActivityResource.Enum.FOSTER_FAMILY,
    resourceId: fosterFamilyId,
    before: { [ABSENCE_KEY]: before == null ? null : serialize(before) },
    after: { [ABSENCE_KEY]: after == null ? null : serialize(after) },
  })
}

/** Activities only support dates at the root of the resource. */
function serialize({ endDate, startDate }: AbsenceData) {
  return {
    endDate: endDate.toISOString(),
    startDate: startDate.toISOString(),
  }
}
