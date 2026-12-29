import type { AnimalDiet } from "@animeaux/prisma"
import { AnimalDietPrescriber } from "@animeaux/prisma"
import type { SerializeFrom } from "@remix-run/node"
import { DateTime } from "luxon"

export const DIET_PRESCRIBER_TRANSLATION: Record<AnimalDietPrescriber, string> =
  {
    [AnimalDietPrescriber.ASSOCIATION]: "Association",
    [AnimalDietPrescriber.OTHER]: "Autre",
    [AnimalDietPrescriber.VETERINARIAN]: "Vétérinaire",
  }

export const SORTED_DIET_PRESCRIBER = [
  AnimalDietPrescriber.ASSOCIATION,
  AnimalDietPrescriber.VETERINARIAN,
  AnimalDietPrescriber.OTHER,
]

/** A diet is still followed on its end date. */
export function isDietOver(diet: SerializeFrom<Pick<AnimalDiet, "endDate">>) {
  return (
    diet.endDate != null &&
    DateTime.fromISO(diet.endDate) < DateTime.now().startOf("day")
  )
}
