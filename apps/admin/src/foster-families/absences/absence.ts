import type { FosterFamily, FosterFamilyAbsence } from "@animeaux/prisma"
import { FosterFamilyAvailability } from "@animeaux/prisma"
import { DateTime } from "luxon"

/** How long before an absence we start to warn about it. */
export const ABSENCE_NOTICE_DAYS = 10

type AbsencePeriod = Pick<FosterFamilyAbsence, "endDate" | "startDate">

/**
 * Applies the absences to the availability: a foster family is unavailable
 * during an absence, then gets its own availability back.
 *
 * The absences must not be over and must be ordered by date, see
 * `getAvailabilitySelect`.
 */
export function applyAbsences<
  TAbsence extends AbsencePeriod,
  TFosterFamily extends Pick<
    FosterFamily,
    "availability" | "availabilityExpirationDate"
  > & { absences: TAbsence[] },
>(fosterFamily: TFosterFamily) {
  const now = DateTime.now()
  const [absence] = fosterFamily.absences

  if (
    absence == null ||
    absence.startDate >
      now.plus({ days: ABSENCE_NOTICE_DAYS }).endOf("day").toJSDate()
  ) {
    return { ...fosterFamily, absence: null }
  }

  const isCurrent = absence.startDate <= now.endOf("day").toJSDate()

  return {
    ...fosterFamily,
    ...(isCurrent ? getAvailabilityDuringAbsence(fosterFamily, absence) : {}),

    /** The current absence, or the one that starts soon. */
    absence: {
      endDate: absence.endDate,
      isCurrent,
      startDate: absence.startDate,
    },
  }
}

function getAvailabilityDuringAbsence(
  fosterFamily: Pick<
    FosterFamily,
    "availability" | "availabilityExpirationDate"
  >,
  absence: AbsencePeriod,
) {
  // The foster family can be unavailable for longer than its absence.
  if (
    fosterFamily.availability === FosterFamilyAvailability.UNAVAILABLE &&
    (fosterFamily.availabilityExpirationDate == null ||
      fosterFamily.availabilityExpirationDate > absence.endDate)
  ) {
    return {}
  }

  return {
    availability: FosterFamilyAvailability.UNAVAILABLE,
    availabilityExpirationDate: absence.endDate,
  }
}

export function formatAbsence(
  { endDate, startDate }: { endDate: string; startDate: string },
  format: Intl.DateTimeFormatOptions = DateTime.DATE_FULL,
) {
  const start = DateTime.fromISO(startDate)
  const end = DateTime.fromISO(endDate)

  return start.hasSame(end, "day")
    ? `le ${start.toLocaleString(format)}`
    : `du ${start.toLocaleString(format)} au ${end.toLocaleString(format)}`
}
