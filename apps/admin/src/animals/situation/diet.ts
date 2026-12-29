import type { AnimalDiet } from "@animeaux/prisma"
import type { SerializeFrom } from "@remix-run/node"
import { DateTime } from "luxon"

/** A diet is still followed on its end date. */
export function isDietOver(diet: SerializeFrom<Pick<AnimalDiet, "endDate">>) {
  return (
    diet.endDate != null &&
    DateTime.fromISO(diet.endDate) < DateTime.now().startOf("day")
  )
}
