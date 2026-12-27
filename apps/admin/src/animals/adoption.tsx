import { orderEnumBy } from "@animeaux/core"
import type { AnimalDraft } from "@animeaux/prisma"
import { AdoptionOption, Status } from "@animeaux/prisma"

import type { IconName } from "#i/generated/icon.js"

export const ADOPTION_OPTION_TRANSLATION: Record<AdoptionOption, string> = {
  [AdoptionOption.WITH_STERILIZATION]: "Avec stérilisation",
  [AdoptionOption.WITHOUT_STERILIZATION]: "Sans stérilisation",
  [AdoptionOption.FREE_DONATION]: "Don libre",
  [AdoptionOption.UNKNOWN]: "Inconnu",
}

export const ADOPTION_OPTION_ICON: Record<AdoptionOption, IconName> = {
  [AdoptionOption.WITH_STERILIZATION]: "icon-scissors-solid",
  [AdoptionOption.WITHOUT_STERILIZATION]: "icon-scissors-solid",
  [AdoptionOption.FREE_DONATION]: "icon-hand-holding-euro-solid",
  [AdoptionOption.UNKNOWN]: "icon-circle-question-solid",
}

export const SORTED_ADOPTION_OPTION = orderEnumBy(
  Object.values(AdoptionOption),
  (adoptionOption) => ADOPTION_OPTION_TRANSLATION[adoptionOption],
)

export function isAdoptionOptionUnknown(
  animal: Pick<AnimalDraft, "adoptionOption" | "status">,
) {
  return (
    animal.status === Status.ADOPTED &&
    (animal.adoptionOption == null ||
      animal.adoptionOption === AdoptionOption.UNKNOWN)
  )
}
