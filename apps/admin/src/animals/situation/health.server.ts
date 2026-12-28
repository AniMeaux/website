import type { Prisma } from "@animeaux/prisma/server"
import { DateTime } from "luxon"

import { HAS_UP_COMMING_STERILISATION_CONDITIONS } from "#i/animals/situation/health.js"

/** Same conditions as `hasUpCommingSterilisation`. */
export function createUpCommingSterilisationWhere() {
  const { ageInMonths, isSterilizationMandatory, isSterilized, status } =
    HAS_UP_COMMING_STERILISATION_CONDITIONS

  const now = DateTime.now()

  return {
    isSterilizationMandatory,
    isSterilized,
    status: { in: status },
    OR: Array.from(ageInMonths, ([species, months]) => ({
      species,
      birthdate: { lte: now.minus({ months }).toJSDate() },
    })),
  } satisfies Prisma.AnimalWhereInput
}
