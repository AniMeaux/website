import { FosterFamilyAnswer } from "@animeaux/prisma"

import type { IconName } from "#i/generated/icon.js"

export const SORTED_ANSWERS = [
  FosterFamilyAnswer.YES,
  FosterFamilyAnswer.NO,
  FosterFamilyAnswer.UNKNOWN,
]

export const ANSWER_TRANSLATION: Record<FosterFamilyAnswer, string> = {
  [FosterFamilyAnswer.NO]: "Non",
  [FosterFamilyAnswer.UNKNOWN]: "Inconnu",
  [FosterFamilyAnswer.YES]: "Oui",
}

export const ANSWER_ICON: Record<FosterFamilyAnswer, IconName> = {
  [FosterFamilyAnswer.NO]: "icon-circle-x-mark-solid",
  [FosterFamilyAnswer.UNKNOWN]: "icon-circle-question-solid",
  [FosterFamilyAnswer.YES]: "icon-circle-check-solid",
}
