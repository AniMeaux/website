import type { FosterFamily, FosterFamilyAnimal } from "@animeaux/prisma"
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

type HouseholdAnimals = Pick<
  FosterFamily,
  "hasFamilyAnimals" | "speciesAlreadyPresent"
> & {
  familyAnimals: Pick<FosterFamilyAnimal, "species">[]
}

/** Species the foster family has, but without knowing each animal. */
export function getSpeciesWithoutDetails(
  fosterFamily: Omit<HouseholdAnimals, "hasFamilyAnimals">,
) {
  return fosterFamily.speciesAlreadyPresent.filter((species) =>
    fosterFamily.familyAnimals.every((animal) => animal.species !== species),
  )
}

export function getCapacity(
  fosterFamily: HouseholdAnimals & { catAndDogCount: CatAndDogCount },
): Capacity {
  const total =
    fosterFamily.catAndDogCount.fostered + fosterFamily.catAndDogCount.owned
  const remaining = MAX_CAT_AND_DOG_COUNT - total

  return {
    isExact:
      fosterFamily.hasFamilyAnimals !== FosterFamilyAnswer.UNKNOWN &&
      !getSpeciesWithoutDetails(fosterFamily).some((species) =>
        CAPACITY_SPECIES.includes(species),
      ),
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
