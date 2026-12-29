import { ActivityResource } from "#i/activity/resource.js"

export enum HistorySection {
  ACCEPTANCE = "ACCEPTANCE",
  CONTACT = "CONTACT",
  HEALTH = "HEALTH",
  HOUSEHOLD = "HOUSEHOLD",
  PICTURES = "PICTURES",
  PROFILE = "PROFILE",
  SITUATION = "SITUATION",
}

export const HISTORY_SECTION_TRANSLATION: Record<HistorySection, string> = {
  [HistorySection.ACCEPTANCE]: "Accueil",
  [HistorySection.CONTACT]: "Coordonnées",
  [HistorySection.HEALTH]: "Santé",
  [HistorySection.HOUSEHOLD]: "Foyer",
  [HistorySection.PICTURES]: "Photos",
  [HistorySection.PROFILE]: "Profil",
  [HistorySection.SITUATION]: "Situation",
}

export const HISTORY_SECTIONS: Record<ActivityResource.Enum, HistorySection[]> =
  {
    [ActivityResource.Enum.ANIMAL]: [
      HistorySection.PROFILE,
      HistorySection.SITUATION,
      HistorySection.HEALTH,
      HistorySection.PICTURES,
    ],
    [ActivityResource.Enum.FOSTER_FAMILY]: [
      HistorySection.CONTACT,
      HistorySection.SITUATION,
      HistorySection.ACCEPTANCE,
      HistorySection.HOUSEHOLD,
    ],
  }
