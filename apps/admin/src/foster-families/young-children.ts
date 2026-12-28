import { DateTime } from "luxon"

const YOUNG_CHILD_MAX_AGE = 6

/**
 * Only the birth year is known, so children are kept until the end of the year
 * of their 6th birthday.
 */
export function isYoungChildBirthYear(birthYear: number) {
  const currentYear = DateTime.now().year

  return (
    birthYear <= currentYear && currentYear - birthYear <= YOUNG_CHILD_MAX_AGE
  )
}

/** Most recent first. */
export function getYoungChildBirthYears() {
  const currentYear = DateTime.now().year

  return Array.from(
    { length: YOUNG_CHILD_MAX_AGE + 1 },
    (_, index) => currentYear - index,
  )
}
