import { Chip } from "#i/core/data-display/chip.js"
import { formatAbsence } from "#i/foster-families/absences/absence.js"

type FosterFamilyAbsenceChipProps = {
  absence: null | { endDate: string; isCurrent: boolean; startDate: string }
}

/** During the absence, the availability already tells it. */
export function FosterFamilyAbsenceChip({
  absence,
}: FosterFamilyAbsenceChipProps) {
  if (absence == null || absence.isCurrent) {
    return null
  }

  return (
    <Chip
      variant="secondary"
      color="orange"
      icon="icon-calendar-days-solid"
      title={`Absente ${formatAbsence(absence)}`}
    >
      Absente bientôt
    </Chip>
  )
}
