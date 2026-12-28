import { FosterFamilyPreVisitType } from "@animeaux/prisma"

import type { IconName } from "#i/generated/icon.js"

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

export const PRE_VISIT_TYPE_ICON: Record<FosterFamilyPreVisitType, IconName> = {
  [FosterFamilyPreVisitType.IN_PERSON]: "icon-handshake-solid",
  [FosterFamilyPreVisitType.VIDEO]: "icon-video-solid",
}
