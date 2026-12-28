import { FosterFamilyType } from "@animeaux/prisma"

import type { IconName } from "#i/generated/icon.js"

export const SORTED_TYPES = [
  FosterFamilyType.INDIVIDUAL,
  FosterFamilyType.BOARDING_KENNEL,
  FosterFamilyType.OTHER,
  FosterFamilyType.UNKNOWN,
]

export const TYPE_TRANSLATION: Record<FosterFamilyType, string> = {
  [FosterFamilyType.BOARDING_KENNEL]: "Pension",
  [FosterFamilyType.INDIVIDUAL]: "Particulier",
  [FosterFamilyType.OTHER]: "Autre",
  [FosterFamilyType.UNKNOWN]: "Inconnu",
}

export const TYPE_ICON: Record<FosterFamilyType, IconName> = {
  [FosterFamilyType.BOARDING_KENNEL]: "icon-store-solid",
  [FosterFamilyType.INDIVIDUAL]: "icon-user-solid",
  [FosterFamilyType.OTHER]: "icon-tag-solid",
  [FosterFamilyType.UNKNOWN]: "icon-circle-question-solid",
}
