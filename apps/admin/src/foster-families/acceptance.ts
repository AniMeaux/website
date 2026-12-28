import {
  FosterFamilyAge,
  FosterFamilyCare,
  FosterFamilyDuration,
  FosterFamilyTemperament,
} from "@animeaux/prisma"

import type { IconName } from "#i/generated/icon.js"

export const SORTED_AGES_TO_HOST = [
  FosterFamilyAge.JUNIOR,
  FosterFamilyAge.ADULT,
  FosterFamilyAge.SENIOR,
  FosterFamilyAge.MOTHER_WITH_BABIES,
]

export const AGE_TO_HOST_TRANSLATION: Record<FosterFamilyAge, string> = {
  [FosterFamilyAge.ADULT]: "Adulte",
  [FosterFamilyAge.JUNIOR]: "Junior",
  [FosterFamilyAge.MOTHER_WITH_BABIES]: "Mère et bébés",
  [FosterFamilyAge.SENIOR]: "Sénior",
}

export const AGE_TO_HOST_ICON: Record<FosterFamilyAge, IconName> = {
  [FosterFamilyAge.ADULT]: "icon-circle-progress-2-solid",
  [FosterFamilyAge.JUNIOR]: "icon-circle-progress-1-solid",
  [FosterFamilyAge.MOTHER_WITH_BABIES]: "icon-paw-solid",
  [FosterFamilyAge.SENIOR]: "icon-circle-progress-3-solid",
}

export const SORTED_TEMPERAMENTS_TO_HOST = [
  FosterFamilyTemperament.FEARFUL,
  FosterFamilyTemperament.RUNAWAY,
  FosterFamilyTemperament.AGGRESSIVE,
  FosterFamilyTemperament.FERAL,
  FosterFamilyTemperament.CATEGORIZED_DOG,
]

export const TEMPERAMENT_TO_HOST_TRANSLATION: Record<
  FosterFamilyTemperament,
  string
> = {
  [FosterFamilyTemperament.AGGRESSIVE]: "Agressif",
  [FosterFamilyTemperament.CATEGORIZED_DOG]: "Chien catégorisé",
  [FosterFamilyTemperament.FEARFUL]: "Craintif",
  [FosterFamilyTemperament.FERAL]: "Sauvage",
  [FosterFamilyTemperament.RUNAWAY]: "Fugueur",
}

export const SORTED_CARE_TO_PROVIDE = [
  FosterFamilyCare.BOTTLE_FEEDING,
  FosterFamilyCare.CORYZA,
  FosterFamilyCare.DIABETES,
  FosterFamilyCare.GIARDIASIS,
  FosterFamilyCare.QUARANTINE,
  FosterFamilyCare.RINGWORM,
  FosterFamilyCare.FREE_CAT_CONVALESCENCE,
]

export const CARE_TO_PROVIDE_TRANSLATION: Record<FosterFamilyCare, string> = {
  [FosterFamilyCare.BOTTLE_FEEDING]: "Biberonnage",
  [FosterFamilyCare.CORYZA]: "Coryza",
  [FosterFamilyCare.DIABETES]: "Diabète",
  [FosterFamilyCare.FREE_CAT_CONVALESCENCE]: "Convalescence de chat libre",
  [FosterFamilyCare.GIARDIASIS]: "Giardiose",
  [FosterFamilyCare.QUARANTINE]: "Quarantaine",
  [FosterFamilyCare.RINGWORM]: "Teigne",
}

export const SORTED_DURATIONS_TO_HOST = [
  FosterFamilyDuration.UNTIL_ADOPTION,
  FosterFamilyDuration.FEW_WEEKS,
  FosterFamilyDuration.RETIREMENT,
]

export const DURATION_TO_HOST_TRANSLATION: Record<
  FosterFamilyDuration,
  string
> = {
  [FosterFamilyDuration.FEW_WEEKS]: "Quelques semaines",
  [FosterFamilyDuration.RETIREMENT]: "Panier retraite",
  [FosterFamilyDuration.UNTIL_ADOPTION]: "Jusqu’à l’adoption",
}
