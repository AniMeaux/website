import { AnimalWeigher } from "@animeaux/prisma"

export const WEIGHER_TRANSLATION: Record<AnimalWeigher, string> = {
  [AnimalWeigher.ASSOCIATION]: "Association",
  [AnimalWeigher.FOSTER_FAMILY]: "Famille d’accueil",
  [AnimalWeigher.VETERINARIAN]: "Vétérinaire",
}

export const SORTED_WEIGHERS = [
  AnimalWeigher.ASSOCIATION,
  AnimalWeigher.FOSTER_FAMILY,
  AnimalWeigher.VETERINARIAN,
]

/** Used after "par". */
export const WEIGHER_AGENT_TRANSLATION: Record<AnimalWeigher, string> = {
  [AnimalWeigher.ASSOCIATION]: "l’association",
  [AnimalWeigher.FOSTER_FAMILY]: "la famille d’accueil",
  [AnimalWeigher.VETERINARIAN]: "le vétérinaire",
}
