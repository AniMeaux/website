import type { FosterFamily } from "@animeaux/prisma"
import { FosterFamilyAnswer, Species } from "@animeaux/prisma"

/** Cats and dogs of the foster family count too. */
export const MAX_CAT_AND_DOG_COUNT = 9

const ALMOST_FULL_REMAINING_COUNT = 2

export const CAPACITY_SPECIES: Species[] = [Species.CAT, Species.DOG]

export type CatAndDogCount = {
  /** Our animals. */
  fostered: number

  /** The animals of the foster family. */
  owned: number
}

export type CapacityLevel = "available" | "almost-full" | "full" | "exceeded"

export type Capacity = {
  /** When `false`, there are at least `total` animals. */
  isExact: boolean
  level: CapacityLevel
  remaining: number
  total: number
}

export function getCapacity(
  fosterFamily: Pick<FosterFamily, "hasFamilyAnimals"> & {
    catAndDogCount: CatAndDogCount
  },
): Capacity {
  const total =
    fosterFamily.catAndDogCount.fostered + fosterFamily.catAndDogCount.owned
  const remaining = MAX_CAT_AND_DOG_COUNT - total

  return {
    isExact: fosterFamily.hasFamilyAnimals !== FosterFamilyAnswer.UNKNOWN,
    level:
      remaining < 0
        ? "exceeded"
        : remaining === 0
          ? "full"
          : remaining <= ALMOST_FULL_REMAINING_COUNT
            ? "almost-full"
            : "available",
    remaining: Math.max(remaining, 0),
    total,
  }
}
