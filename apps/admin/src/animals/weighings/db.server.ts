import type {
  Animal,
  AnimalWeigher,
  AnimalWeighing,
  Prisma,
} from "@animeaux/prisma/server"
import { DateTime } from "luxon"

import { ActivityAction } from "#i/activity/action.js"
import { Activity } from "#i/activity/db.server.js"
import { WEIGHING_KEY } from "#i/activity/history/fields.js"
import { ActivityResource } from "#i/activity/resource.js"
import { formatWeight, WEIGHT_RANGE } from "#i/animals/weighings/weight.js"
import { NotFoundError } from "#i/core/errors.server.js"
import { prisma } from "#i/core/prisma.server.js"

/** Most recent first. */
export const ANIMAL_WEIGHINGS_ARGS = {
  orderBy: [{ date: "desc" }, { createdAt: "desc" }],
  select: { date: true, id: true, weighedBy: true, weightInGrams: true },
} satisfies Prisma.Animal$weighingsArgs

/**
 * A misplaced comma multiplies or divides the weight by 10, which can't happen
 * for real in such a short time.
 */
const IMPLAUSIBLE_RATIO = 10
const COMPARABLE_DAYS = 30

type WeighingInput = {
  date: Date
  weighedBy: null | AnimalWeigher
  /** In kilograms. */
  weight: number
}

type WeighingData = Pick<AnimalWeighing, "date" | "weighedBy" | "weightInGrams">

export class InvalidWeighingError extends Error {
  constructor(
    readonly key: "date" | "weight",
    message: string,
  ) {
    super(message)
  }
}

export class AnimalWeighingDbDelegate {
  async create(
    animalId: Animal["id"],
    input: WeighingInput,
    currentUser: { id: string },
  ) {
    const data = toData(input)

    await prisma.$transaction(async (prisma) => {
      await validate(prisma, animalId, data)
      await prisma.animalWeighing.create({ data: { ...data, animalId } })
    })

    await createActivity(animalId, null, data, currentUser)
  }

  async update(
    animalId: Animal["id"],
    id: AnimalWeighing["id"],
    input: WeighingInput,
    currentUser: { id: string },
  ) {
    const data = toData(input)

    const currentWeighing = await prisma.$transaction(async (prisma) => {
      const currentWeighing = await findWeighing(prisma, animalId, id)
      await validate(prisma, animalId, data, id)
      await prisma.animalWeighing.update({ where: { id }, data })
      return currentWeighing
    })

    await createActivity(animalId, currentWeighing, data, currentUser)
  }

  async delete(
    animalId: Animal["id"],
    id: AnimalWeighing["id"],
    currentUser: { id: string },
  ) {
    const currentWeighing = await prisma.$transaction(async (prisma) => {
      const currentWeighing = await findWeighing(prisma, animalId, id)
      await prisma.animalWeighing.delete({ where: { id } })
      return currentWeighing
    })

    await createActivity(animalId, currentWeighing, null, currentUser)
  }
}

function toData({ weight, ...input }: WeighingInput): WeighingData {
  return { ...input, weightInGrams: Math.round(weight * 1000) }
}

async function findWeighing(
  prisma: Prisma.TransactionClient,
  animalId: Animal["id"],
  id: AnimalWeighing["id"],
) {
  const weighing = await prisma.animalWeighing.findFirst({
    where: { id, animalId },
  })

  if (weighing == null) {
    throw new NotFoundError()
  }

  return weighing
}

async function validate(
  prisma: Prisma.TransactionClient,
  animalId: Animal["id"],
  { date, weightInGrams }: WeighingData,
  /** The weighing being updated must not be compared with itself. */
  ignoredId?: AnimalWeighing["id"],
) {
  const animal = await prisma.animal.findUnique({
    where: { id: animalId },
    select: { birthdate: true, species: true },
  })

  if (animal == null) {
    throw new NotFoundError()
  }

  if (date > DateTime.now().endOf("day").toJSDate()) {
    throw new InvalidWeighingError(
      "date",
      "Veuillez entrer une date passée ou celle du jour",
    )
  }

  if (date < DateTime.fromJSDate(animal.birthdate).startOf("day").toJSDate()) {
    throw new InvalidWeighingError(
      "date",
      "Cette date est avant la naissance de l’animal",
    )
  }

  const { min, max } = WEIGHT_RANGE[animal.species]

  if (weightInGrams < min || weightInGrams > max) {
    throw new InvalidWeighingError(
      "weight",
      `Ce poids semble improbable, veuillez entrer entre ${formatWeight(min)} et ${formatWeight(max)}`,
    )
  }

  const where = { animalId, id: { not: ignoredId } }
  const day = DateTime.fromJSDate(date)

  const closestWeighings = [
    await prisma.animalWeighing.findFirst({
      where: {
        ...where,
        date: {
          lte: date,
          gte: day.minus({ days: COMPARABLE_DAYS }).toJSDate(),
        },
      },
      orderBy: ANIMAL_WEIGHINGS_ARGS.orderBy,
    }),
    await prisma.animalWeighing.findFirst({
      where: {
        ...where,
        date: { gt: date, lte: day.plus({ days: COMPARABLE_DAYS }).toJSDate() },
      },
      orderBy: { date: "asc" },
    }),
  ]

  for (const weighing of closestWeighings) {
    if (
      weighing != null &&
      Math.max(weightInGrams, weighing.weightInGrams) >=
        IMPLAUSIBLE_RATIO * Math.min(weightInGrams, weighing.weightInGrams)
    ) {
      const otherDate = DateTime.fromJSDate(weighing.date).toLocaleString(
        DateTime.DATE_FULL,
      )

      throw new InvalidWeighingError(
        "weight",
        `Ce poids est trop éloigné de celui du ${otherDate} (${formatWeight(weighing.weightInGrams)}). Vérifiez la virgule, ou corrigez d’abord l’autre pesée`,
      )
    }
  }
}

/** Weighings are part of the history of the animal. */
async function createActivity(
  animalId: Animal["id"],
  before: null | WeighingData,
  after: null | WeighingData,
  currentUser: { id: string },
) {
  await Activity.create({
    currentUser,
    action: ActivityAction.Enum.UPDATE,
    resource: ActivityResource.Enum.ANIMAL,
    resourceId: animalId,
    before: { [WEIGHING_KEY]: serializeForActivity(before) },
    after: { [WEIGHING_KEY]: serializeForActivity(after) },
  })
}

/** Activities only support dates at the root of the resource. */
function serializeForActivity(weighing: null | WeighingData) {
  return weighing == null
    ? null
    : {
        date: weighing.date.toISOString(),
        weighedBy: weighing.weighedBy,
        weightInGrams: weighing.weightInGrams,
      }
}
