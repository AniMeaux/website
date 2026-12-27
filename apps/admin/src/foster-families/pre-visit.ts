import { FosterFamilyPreVisitType } from "@animeaux/prisma"

export const PRE_VISIT_TYPE_TRANSLATION: Record<
  FosterFamilyPreVisitType,
  string
> = {
  [FosterFamilyPreVisitType.IN_PERSON]: "En physique",
  [FosterFamilyPreVisitType.VIDEO]: "En visio",
}

export const SORTED_PRE_VISIT_TYPES = [
  FosterFamilyPreVisitType.IN_PERSON,
  FosterFamilyPreVisitType.VIDEO,
]
