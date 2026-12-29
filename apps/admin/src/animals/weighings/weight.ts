import { Species } from "@animeaux/prisma"

type WeightRange = { min: number; max: number }

/** In grams. Wide on purpose, it's only meant to catch typing mistakes. */
export const WEIGHT_RANGE: Record<Species, WeightRange> = {
  [Species.BIRD]: { min: 1, max: 20_000 },
  [Species.CAT]: { min: 60, max: 20_000 },
  [Species.DOG]: { min: 60, max: 120_000 },
  [Species.REPTILE]: { min: 1, max: 100_000 },
  [Species.RODENT]: { min: 1, max: 15_000 },
}

export function formatWeight(weightInGrams: number) {
  return `${formatKilograms(weightInGrams)}\u00a0kg`
}

/** Grams are always visible for small weights: `0,120`. */
export function formatKilograms(weightInGrams: number) {
  return (weightInGrams / 1000).toLocaleString("fr-FR", {
    minimumFractionDigits: weightInGrams < 1000 ? 3 : 0,
    maximumFractionDigits: 3,
    useGrouping: false,
  })
}
