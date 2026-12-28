import type { FosterFamily } from "@animeaux/prisma"
import { DateTime } from "luxon"

const YOUNG_CHILD_AGE_LIMIT = 6

/** Older children can still be chosen if they were already saved. */
const MAX_AGE_TO_CHOOSE = 25

/**
 * Only the birth year is known, so a child is seen as young until the end of
 * the year of their 6th birthday.
 */
export function getYoungChildBirthYears() {
  return getLastYears(YOUNG_CHILD_AGE_LIMIT)
}

export function getChildBirthYearsToChoose() {
  return getLastYears(MAX_AGE_TO_CHOOSE)
}

export function getYoungChildCount(
  fosterFamily: Pick<FosterFamily, "childrenBirthYears">,
) {
  const youngChildBirthYears = getYoungChildBirthYears()

  return fosterFamily.childrenBirthYears.filter((birthYear) =>
    youngChildBirthYears.includes(birthYear),
  ).length
}

export function getYoungChildrenLabel(count: number) {
  return count > 1
    ? `${count} enfants de moins de 6 ans au foyer`
    : "Un enfant de moins de 6 ans au foyer"
}

/** Most recent first, starting from the current year. */
function getLastYears(maxAge: number) {
  const currentYear = DateTime.now().year

  return Array.from({ length: maxAge + 1 }, (_, index) => currentYear - index)
}
