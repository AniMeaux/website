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
  FosterFamilyTemperament.DESTRUCTIVE,
  FosterFamilyTemperament.FERAL,
  FosterFamilyTemperament.NOT_HOUSE_TRAINED,
  FosterFamilyTemperament.NOISY,
  FosterFamilyTemperament.SEPARATION_ANXIETY,
  FosterFamilyTemperament.CATEGORIZED_DOG,
]

export const TEMPERAMENT_TO_HOST_TRANSLATION: Record<
  FosterFamilyTemperament,
  string
> = {
  [FosterFamilyTemperament.AGGRESSIVE]: "Agressif",
  [FosterFamilyTemperament.CATEGORIZED_DOG]: "Chien catégorisé",
  [FosterFamilyTemperament.DESTRUCTIVE]: "Destructeur",
  [FosterFamilyTemperament.FEARFUL]: "Craintif",
  [FosterFamilyTemperament.FERAL]: "Sauvage",
  [FosterFamilyTemperament.NOISY]: "Bruyant",
  [FosterFamilyTemperament.NOT_HOUSE_TRAINED]: "Malpropre",
  [FosterFamilyTemperament.RUNAWAY]: "Fugueur",
  [FosterFamilyTemperament.SEPARATION_ANXIETY]: "Supporte mal la solitude",
}

export const SORTED_CARE_TO_PROVIDE = [
  FosterFamilyCare.BOTTLE_FEEDING,
  FosterFamilyCare.CORYZA,
  FosterFamilyCare.DIABETES,
  FosterFamilyCare.GIARDIASIS,
  FosterFamilyCare.QUARANTINE,
  FosterFamilyCare.RINGWORM,
  FosterFamilyCare.FREE_CAT_CONVALESCENCE,
  FosterFamilyCare.HEAVY_CARE,
]

export const CARE_TO_PROVIDE_TRANSLATION: Record<FosterFamilyCare, string> = {
  [FosterFamilyCare.BOTTLE_FEEDING]: "Biberonnage",
  [FosterFamilyCare.CORYZA]: "Coryza",
  [FosterFamilyCare.DIABETES]: "Diabète",
  [FosterFamilyCare.FREE_CAT_CONVALESCENCE]: "Convalescence de chat libre",
  [FosterFamilyCare.GIARDIASIS]: "Giardiose",
  [FosterFamilyCare.HEAVY_CARE]: "Soins lourds",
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

export const TEMPERAMENT_TO_HOST_ICON: Record<
  FosterFamilyTemperament,
  IconName
> = {
  [FosterFamilyTemperament.AGGRESSIVE]: "icon-bolt-solid",
  [FosterFamilyTemperament.CATEGORIZED_DOG]: "icon-shield-dog-solid",
  [FosterFamilyTemperament.DESTRUCTIVE]: "icon-bomb-solid",
  [FosterFamilyTemperament.FEARFUL]: "icon-face-frown-open-solid",
  [FosterFamilyTemperament.FERAL]: "icon-scratches-solid",
  [FosterFamilyTemperament.NOISY]: "icon-volume-high-solid",
  [FosterFamilyTemperament.NOT_HOUSE_TRAINED]: "icon-toilet-solid",
  [FosterFamilyTemperament.RUNAWAY]: "icon-person-running-solid",
  [FosterFamilyTemperament.SEPARATION_ANXIETY]: "icon-heart-crack-solid",
}

export const CARE_TO_PROVIDE_ICON: Record<FosterFamilyCare, IconName> = {
  [FosterFamilyCare.BOTTLE_FEEDING]: "icon-baby-bottle-solid",
  [FosterFamilyCare.CORYZA]: "icon-virus-solid",
  [FosterFamilyCare.DIABETES]: "icon-droplet-solid",
  [FosterFamilyCare.FREE_CAT_CONVALESCENCE]: "icon-bed-solid",
  [FosterFamilyCare.GIARDIASIS]: "icon-stomach-solid",
  [FosterFamilyCare.HEAVY_CARE]: "icon-bone-broken-solid",
  [FosterFamilyCare.QUARANTINE]: "icon-house-lock-solid",
  [FosterFamilyCare.RINGWORM]: "icon-mushroom-solid",
}

export const DURATION_TO_HOST_ICON: Record<FosterFamilyDuration, IconName> = {
  [FosterFamilyDuration.FEW_WEEKS]: "icon-calendar-days-solid",
  [FosterFamilyDuration.RETIREMENT]: "icon-couch-solid",
  [FosterFamilyDuration.UNTIL_ADOPTION]: "icon-heart-solid",
}
