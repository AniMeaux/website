import type { AnimalDiet, Prisma } from "@animeaux/prisma/server"
import { DateTime } from "luxon"

export const ANIMAL_DIET_SELECT = {
  endDate: true,
  food: true,
  isSpecific: true,
  prescribedBy: true,
  quantity: true,
  reason: true,
  startDate: true,
} satisfies Prisma.AnimalDietSelect

export type AnimalDietData = Pick<AnimalDiet, keyof typeof ANIMAL_DIET_SELECT>

export class InvalidDietEndDateError extends Error {}
export class MissingDietFoodError extends Error {}

export function validateDiet(diet: null | AnimalDietData) {
  if (diet == null || !diet.isSpecific) {
    return
  }

  if (diet.food == null) {
    throw new MissingDietFoodError()
  }

  if (
    diet.startDate != null &&
    diet.endDate != null &&
    diet.endDate < diet.startDate
  ) {
    throw new InvalidDietEndDateError()
  }
}

export function normalizeDiet(diet: AnimalDietData): AnimalDietData {
  if (diet.isSpecific) {
    return diet
  }

  return {
    endDate: null,
    food: null,
    isSpecific: false,
    prescribedBy: null,
    quantity: null,
    reason: null,
    startDate: null,
  }
}

/** Without an answer, the known diet is kept. */
export function createDietUpsert(diet: null | AnimalDietData) {
  if (diet == null) {
    return undefined
  }

  const data = normalizeDiet(diet)
  return { upsert: { create: data, update: data } }
}

/** Activities only support dates at the root of the resource. */
export function serializeDietForActivity<
  TAnimal extends { diet: null | AnimalDietData },
>({ diet, ...animal }: TAnimal) {
  return {
    ...animal,
    diet:
      diet == null
        ? null
        : {
            ...diet,
            endDate: diet.endDate?.toISOString() ?? null,
            startDate: diet.startDate?.toISOString() ?? null,
          },
  }
}

/** Same condition as `isDietOver`. */
export function createSpecificDietWhere() {
  return {
    diet: {
      isSpecific: true,
      OR: [
        { endDate: null },
        { endDate: { gte: DateTime.now().startOf("day").toJSDate() } },
      ],
    },
  } satisfies Prisma.AnimalWhereInput
}
