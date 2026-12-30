import type {
  Animal,
  AnimalDiet,
  AnimalWeighing,
  FosterFamily,
  FosterFamilyAnimal,
} from "@animeaux/prisma"
import { Gender } from "@animeaux/prisma"
import { difference } from "es-toolkit/array"
import { DateTime } from "luxon"

import { HistorySection } from "#i/activity/history/section.js"
import { ActivityResource } from "#i/activity/resource.js"
import { ADOPTION_OPTION_TRANSLATION } from "#i/animals/adoption.js"
import { GENDER_TRANSLATION } from "#i/animals/gender.js"
import { PICK_UP_REASON_TRANSLATION } from "#i/animals/pick-up.js"
import { SCREENING_RESULT_TRANSLATION } from "#i/animals/screening.js"
import { DIAGNOSIS_TRANSLATION } from "#i/animals/situation/diagnosis.js"
import { DIET_PRESCRIBER_TRANSLATION } from "#i/animals/situation/diet.js"
import {
  SPECIES_PLURAL_TRANSLATION,
  SPECIES_TRANSLATION,
} from "#i/animals/species.js"
import { STATUS_TRANSLATION } from "#i/animals/status.js"
import { WEIGHER_AGENT_TRANSLATION } from "#i/animals/weighings/weigher.js"
import { formatWeight } from "#i/animals/weighings/weight.js"
import { formatCommentDate, NOTE_LABEL } from "#i/comments/form-data.js"
import { formatAbsence } from "#i/foster-families/absences/absence.js"
import {
  AGE_TO_HOST_TRANSLATION,
  CARE_TO_PROVIDE_TRANSLATION,
  DURATION_TO_HOST_TRANSLATION,
  TEMPERAMENT_TO_HOST_TRANSLATION,
} from "#i/foster-families/acceptance.js"
import { ANSWER_TRANSLATION } from "#i/foster-families/answer.js"
import { AVAILABILITY_TRANSLATION } from "#i/foster-families/availability.js"
import {
  GARDEN_TRANSLATION,
  HOUSING_TRANSLATION,
} from "#i/foster-families/housing.js"
import { PRE_VISIT_TYPE_TRANSLATION } from "#i/foster-families/pre-visit.js"
import { TYPE_TRANSLATION } from "#i/foster-families/type.js"

const { ACCEPTANCE, CONTACT, HEALTH, HOUSEHOLD, PICTURES, PROFILE, SITUATION } =
  HistorySection

export type HistoryReference = "breed" | "color" | "fosterFamily" | "user"

export type HistorySide = "after" | "before"

export type HistoryField = {
  label: string
  section: HistorySection

  /** The value is the ID of another resource, its name is displayed. */
  reference?: HistoryReference

  /** `null` means that there is nothing to display. */
  format: (
    value: unknown,
    otherValue: unknown,
    side: HistorySide,
  ) => null | string
}

type TechnicalKey = "createdAt" | "id" | "updatedAt"
type Fields<TKey extends string> = Record<TKey, HistoryField>

const SCREENING_LABELS = pickGender(SCREENING_RESULT_TRANSLATION, Gender.MALE)
const DIAGNOSIS_LABELS = pickGender(DIAGNOSIS_TRANSLATION, Gender.MALE)

/** The shared text, before each comment was saved on its own. */
type LegacyCommentsKey = "comments"

const ANIMAL_FIELDS: Fields<
  Exclude<keyof Animal, TechnicalKey | "legacyComments"> | LegacyCommentsKey
> = {
  // Profile
  name: { label: "Nom", section: PROFILE, format: formatText },
  alias: { label: "Alias", section: PROFILE, format: formatText },
  species: {
    label: "Espèce",
    section: PROFILE,
    format: formatEnum(SPECIES_TRANSLATION),
  },
  breedId: {
    label: "Race",
    section: PROFILE,
    reference: "breed",
    format: formatText,
  },
  colorId: {
    label: "Couleur",
    section: PROFILE,
    reference: "color",
    format: formatText,
  },
  birthdate: {
    label: "Date de naissance",
    section: PROFILE,
    format: formatDate,
  },
  gender: {
    label: "Genre",
    section: PROFILE,
    format: formatEnum(GENDER_TRANSLATION),
  },
  iCadNumber: { label: "Numéro I-CAD", section: PROFILE, format: formatText },
  isOkCats: { label: "Ok chats", section: PROFILE, format: formatAgreement },
  isOkDogs: { label: "Ok chiens", section: PROFILE, format: formatAgreement },
  isOkChildren: {
    label: "Ok enfants",
    section: PROFILE,
    format: formatAgreement,
  },
  description: {
    label: "Description publique",
    section: PROFILE,
    format: formatText,
  },

  // Situation
  status: {
    label: "Statut",
    section: SITUATION,
    format: formatEnum(STATUS_TRANSLATION),
  },
  hasPendingRequest: {
    label: "Demande en cours",
    section: SITUATION,
    format: formatBoolean,
  },
  adoptionDate: {
    label: "Date d’adoption",
    section: SITUATION,
    format: formatDate,
  },
  adoptionOption: {
    label: "Option d’adoption",
    section: SITUATION,
    format: formatEnum(ADOPTION_OPTION_TRANSLATION),
  },
  freeCity: {
    label: "Ville (animal libre)",
    section: SITUATION,
    format: formatText,
  },
  freeComment: {
    label: "Informations complémentaires (animal libre)",
    section: SITUATION,
    format: formatText,
  },
  managerId: {
    label: "Responsable",
    section: SITUATION,
    reference: "user",
    format: formatText,
  },
  fosterFamilyId: {
    label: "Famille d’accueil",
    section: SITUATION,
    reference: "fosterFamily",
    format: formatText,
  },
  pickUpDate: {
    label: "Date de prise en charge",
    section: SITUATION,
    format: formatDate,
  },
  pickUpLocation: {
    label: "Lieu de prise en charge",
    section: SITUATION,
    format: formatText,
  },
  pickUpReason: {
    label: "Raison de la prise en charge",
    section: SITUATION,
    format: formatEnum(PICK_UP_REASON_TRANSLATION),
  },
  comments: {
    label: "Commentaires privés",
    section: SITUATION,
    format: formatText,
  },

  // Health
  isSterilized: { label: "Stérilisé", section: HEALTH, format: formatBoolean },
  isSterilizationMandatory: {
    label: "Stérilisation obligatoire",
    section: HEALTH,
    format: formatBoolean,
  },
  sterilizationDate: {
    label: "Date de stérilisation",
    section: HEALTH,
    format: formatDate,
  },
  isSterilizationDateUnknown: {
    label: "Date de stérilisation non connue",
    section: HEALTH,
    format: formatBoolean,
  },
  isVaccinationMandatory: {
    label: "Vaccination obligatoire",
    section: HEALTH,
    format: formatBoolean,
  },
  lastVaccinationDate: {
    label: "Dernière vaccination",
    section: HEALTH,
    format: formatDate,
  },
  nextVaccinationDate: {
    label: "Prochaine vaccination",
    section: HEALTH,
    format: formatDate,
  },
  lastDewormingDate: {
    label: "Dernier vermifuge",
    section: HEALTH,
    format: formatDate,
  },
  lastDewormingProduct: {
    label: "Vermifuge utilisé",
    section: HEALTH,
    format: formatText,
  },
  lastFleaTreatmentDate: {
    label: "Dernier antipuce",
    section: HEALTH,
    format: formatDate,
  },
  lastFleaTreatmentProduct: {
    label: "Antipuce utilisé",
    section: HEALTH,
    format: formatText,
  },
  screeningFiv: {
    label: "Dépistage FIV",
    section: HEALTH,
    format: formatEnum(SCREENING_LABELS),
  },
  screeningFivDate: {
    label: "Date du test FIV",
    section: HEALTH,
    format: formatDate,
  },
  screeningFelv: {
    label: "Dépistage FeLV",
    section: HEALTH,
    format: formatEnum(SCREENING_LABELS),
  },
  screeningFelvDate: {
    label: "Date du test FeLV",
    section: HEALTH,
    format: formatDate,
  },
  diagnosis: {
    label: "Diagnose",
    section: HEALTH,
    format: formatEnum(DIAGNOSIS_LABELS),
  },
  diagnosisDate: {
    label: "Date de la diagnose",
    section: HEALTH,
    format: formatDate,
  },
  diagnosisVeterinarian: {
    label: "Vétérinaire de la diagnose",
    section: HEALTH,
    format: formatText,
  },

  // Pictures
  // Replaced pictures are deleted, so they can't be displayed.
  avatar: {
    label: "Photo principale",
    section: PICTURES,
    format: (_value, _otherValue, side) =>
      side === "before" ? "Ancienne photo" : "Nouvelle photo",
  },
  pictures: {
    label: "Autres photos",
    section: PICTURES,
    format: formatPictures,
  },
}

/** The diet is a nested object, its fields are displayed like the others. */
export const DIET_KEY = "diet"

type DietKey = Exclude<
  keyof AnimalDiet,
  TechnicalKey | "animalId" | "draftOwnerId"
>

const DIET_FIELDS: Fields<`${typeof DIET_KEY}.${DietKey}`> = {
  "diet.isSpecific": {
    label: "Alimentation spécifique",
    section: HEALTH,
    format: formatBoolean,
  },
  "diet.food": {
    label: "Alimentation : quoi",
    section: HEALTH,
    format: formatText,
  },
  "diet.quantity": {
    label: "Alimentation : quantité",
    section: HEALTH,
    format: formatText,
  },
  "diet.prescribedBy": {
    label: "Alimentation : prescrite par",
    section: HEALTH,
    format: formatEnum(DIET_PRESCRIBER_TRANSLATION),
  },
  "diet.startDate": {
    label: "Alimentation : depuis",
    section: HEALTH,
    format: formatDate,
  },
  "diet.endDate": {
    label: "Alimentation : jusqu’au",
    section: HEALTH,
    format: formatDate,
  },
  "diet.reason": {
    label: "Alimentation : pourquoi",
    section: HEALTH,
    format: formatText,
  },
}

/** A single weighing is saved in each activity. */
export const WEIGHING_KEY = "weighing"

const WEIGHING_FIELDS: Fields<typeof WEIGHING_KEY> = {
  [WEIGHING_KEY]: { label: "Pesée", section: HEALTH, format: formatWeighing },
}

/** A single comment is saved in each activity. */
export const COMMENT_KEY = "comment"

const COMMENT_FIELDS: Fields<typeof COMMENT_KEY> = {
  [COMMENT_KEY]: {
    label: "Commentaire privé",
    section: SITUATION,
    format: formatComment,
  },
}

/** A single absence is saved in each activity. */
export const ABSENCE_KEY = "absence"

const FOSTER_FAMILY_FIELDS: Fields<
  | Exclude<keyof FosterFamily, TechnicalKey | "legacyComments">
  | "familyAnimals"
  | LegacyCommentsKey
  | typeof ABSENCE_KEY
> = {
  // Contact
  displayName: { label: "Nom", section: CONTACT, format: formatText },
  phone: { label: "Téléphone", section: CONTACT, format: formatText },
  email: { label: "Email", section: CONTACT, format: formatText },
  address: { label: "Adresse", section: CONTACT, format: formatText },
  zipCode: { label: "Code postal", section: CONTACT, format: formatText },
  city: { label: "Ville", section: CONTACT, format: formatText },

  // Situation
  type: {
    label: "Type de famille d’accueil",
    section: SITUATION,
    format: formatEnum(TYPE_TRANSLATION),
  },
  availability: {
    label: "Disponibilité",
    section: SITUATION,
    format: formatEnum(AVAILABILITY_TRANSLATION),
  },
  availabilityExpirationDate: {
    label: "Disponibilité valable jusqu’au",
    section: SITUATION,
    format: formatDate,
  },
  exclusivityReason: {
    label: "Raison de l’exclusivité",
    section: SITUATION,
    format: formatText,
  },
  [ABSENCE_KEY]: {
    label: "Absence",
    section: SITUATION,
    format: formatAbsenceValue,
  },
  isArchived: { label: "Archivée", section: SITUATION, format: formatBoolean },
  isBanned: { label: "Bannie", section: SITUATION, format: formatBoolean },
  preVisitDate: {
    label: "Pré-visite faite le",
    section: SITUATION,
    format: formatDate,
  },
  preVisitType: {
    label: "Type de pré-visite",
    section: SITUATION,
    format: formatEnum(PRE_VISIT_TYPE_TRANSLATION),
  },
  preVisitUserId: {
    label: "Pré-visite faite par",
    section: SITUATION,
    reference: "user",
    format: formatText,
  },
  preVisitExternalName: {
    label: "Pré-visite faite par (hors équipe)",
    section: SITUATION,
    format: formatText,
  },
  comments: {
    label: "Commentaires privés",
    section: SITUATION,
    format: formatText,
  },

  // Acceptance
  speciesToHost: {
    label: "Espèces à accueillir",
    section: ACCEPTANCE,
    format: formatEnumList(SPECIES_PLURAL_TRANSLATION),
  },
  agesToHost: {
    label: "Âges acceptés",
    section: ACCEPTANCE,
    format: formatEnumList(AGE_TO_HOST_TRANSLATION),
  },
  gendersToHost: {
    label: "Genres acceptés",
    section: ACCEPTANCE,
    format: formatEnumList(GENDER_TRANSLATION),
  },
  temperamentsToHost: {
    label: "Caractères acceptés",
    section: ACCEPTANCE,
    format: formatEnumList(TEMPERAMENT_TO_HOST_TRANSLATION),
  },
  careToProvide: {
    label: "Soins possibles",
    section: ACCEPTANCE,
    format: formatEnumList(CARE_TO_PROVIDE_TRANSLATION),
  },
  durationsToHost: {
    label: "Durée d’accueil",
    section: ACCEPTANCE,
    format: formatEnumList(DURATION_TO_HOST_TRANSLATION),
  },
  emergencies: {
    label: "Accueils court terme et d’urgence",
    section: ACCEPTANCE,
    format: formatBoolean,
  },

  // Household
  housing: {
    label: "Type de logement",
    section: HOUSEHOLD,
    format: formatEnum(HOUSING_TRANSLATION),
  },
  surface: {
    label: "Surface",
    section: HOUSEHOLD,
    format: (value) => (value == null ? null : `${String(value)} m²`),
  },
  garden: {
    label: "Présence d’un jardin",
    section: HOUSEHOLD,
    format: formatEnum(GARDEN_TRANSLATION),
  },
  hasBalcony: {
    label: "Présence d’un balcon",
    section: HOUSEHOLD,
    format: formatEnum(ANSWER_TRANSLATION),
  },
  hasSecuredWindows: {
    label: "Fenêtres sécurisées",
    section: HOUSEHOLD,
    format: formatEnum(ANSWER_TRANSLATION),
  },
  hasVehicle: {
    label: "Véhiculée",
    section: HOUSEHOLD,
    format: formatEnum(ANSWER_TRANSLATION),
  },
  hasVetAccess: {
    label: "Accès à nos vétérinaires",
    section: HOUSEHOLD,
    format: formatEnum(ANSWER_TRANSLATION),
  },
  hasSupplyAccess: {
    label: "Accès au ravitaillement",
    section: HOUSEHOLD,
    format: formatEnum(ANSWER_TRANSLATION),
  },
  hasChildren: {
    label: "Enfants au foyer",
    section: HOUSEHOLD,
    format: formatEnum(ANSWER_TRANSLATION),
  },
  childrenBirthYears: {
    label: "Année de naissance des enfants",
    section: HOUSEHOLD,
    format: formatList,
  },
  hasFamilyAnimals: {
    label: "A ses propres animaux",
    section: HOUSEHOLD,
    format: formatEnum(ANSWER_TRANSLATION),
  },
  speciesAlreadyPresent: {
    label: "Espèces déjà présentes",
    section: HOUSEHOLD,
    format: formatEnumList(SPECIES_PLURAL_TRANSLATION),
  },
  familyAnimals: {
    label: "Détail de ses animaux",
    section: HOUSEHOLD,
    format: formatFamilyAnimals,
  },
}

/** Ordered like in the pages. */
export const HISTORY_FIELDS: Record<
  ActivityResource.Enum,
  Record<string, HistoryField>
> = {
  [ActivityResource.Enum.ANIMAL]: {
    ...ANIMAL_FIELDS,
    ...DIET_FIELDS,
    ...COMMENT_FIELDS,
    ...WEIGHING_FIELDS,
    ...COMMENT_FIELDS,
  },
  [ActivityResource.Enum.FOSTER_FAMILY]: {
    ...FOSTER_FAMILY_FIELDS,
    ...COMMENT_FIELDS,
  },
}

function pickGender<TKey extends string>(
  translations: Record<TKey, Record<Gender, string>>,
  gender: Gender,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries<Record<Gender, string>>(translations).map(
      ([key, labels]) => [key, labels[gender]],
    ),
  )
}

function formatText(value: unknown) {
  return value == null || value === "" ? null : String(value)
}

function formatDate(value: unknown) {
  return typeof value === "string"
    ? DateTime.fromISO(value).toLocaleString(DateTime.DATE_FULL)
    : null
}

function formatBoolean(value: unknown) {
  return value == null ? null : value === true ? "Oui" : "Non"
}

function formatAgreement(value: unknown) {
  return formatBoolean(value) ?? "Inconnu"
}

function formatEnum(translations: Record<string, string>) {
  // The value may have been removed since it was saved.
  return (value: unknown) =>
    typeof value === "string" ? (translations[value] ?? value) : null
}

function formatList(value: unknown) {
  return Array.isArray(value) && value.length > 0 ? value.join(", ") : null
}

function formatEnumList(translations: Record<string, string>) {
  const formatItem = formatEnum(translations)
  return (value: unknown) => formatList(toArray(value).map(formatItem))
}

function formatPictures(
  value: unknown,
  otherValue: unknown,
  side: HistorySide,
) {
  const pictures = toArray(value)
  const otherPictures = toArray(otherValue)

  if (pictures.length === 0) {
    return "Aucune"
  }

  const count = `${pictures.length} ${pictures.length > 1 ? "photos" : "photo"}`
  const changedCount = difference(pictures, otherPictures).length

  if (changedCount > 0) {
    const label = side === "before" ? "retirée" : "ajoutée"
    return `${count}, dont ${changedCount} ${label}${changedCount > 1 ? "s" : ""}`
  }

  return side === "after" && pictures.length === otherPictures.length
    ? `${count}, dans un autre ordre`
    : count
}

function formatFamilyAnimals(value: unknown) {
  const animals = toArray(value) as Partial<FosterFamilyAnimal>[]

  return animals.length === 0
    ? null
    : animals
        .map((animal) =>
          [
            formatEnum(SPECIES_TRANSLATION)(animal.species),
            formatEnum(GENDER_TRANSLATION)(animal.gender)?.toLowerCase(),
            animal.birthYear == null ? null : `naissance : ${animal.birthYear}`,
            formatDetail("stérilisé", ANSWER_TRANSLATION, animal.isSterilized),
            formatDetail("vacciné", ANSWER_TRANSLATION, animal.isVaccinated),
            formatDetail("FIV", SCREENING_LABELS, animal.screeningFiv),
            formatDetail("FeLV", SCREENING_LABELS, animal.screeningFelv),
          ]
            .filter((detail) => detail != null)
            .join(", "),
        )
        .join("\n")
}

function formatAbsenceValue(value: unknown) {
  return value == null
    ? null
    : formatAbsence(value as { endDate: string; startDate: string })
}

function formatWeighing(value: unknown) {
  if (value == null) {
    return null
  }

  const { date, weighedBy, weightInGrams } = value as Pick<
    AnimalWeighing,
    "weighedBy" | "weightInGrams"
  > & { date: string }

  return [
    formatWeight(weightInGrams),
    `le ${formatDate(date)}`,
    weighedBy == null ? null : `par ${WEIGHER_AGENT_TRANSLATION[weighedBy]}`,
  ]
    .filter((detail) => detail != null)
    .join(", ")
}

function formatComment(value: unknown) {
  if (value == null) {
    return null
  }

  const { authorName, effectiveDate, text } = value as {
    authorName: null | string
    effectiveDate: null | string
    text: string
  }

  const header = [
    authorName ?? NOTE_LABEL,
    effectiveDate == null ? null : formatCommentDate(effectiveDate),
  ]
    .filter((detail) => detail != null)
    .join(", ")

  return `${header}\n${text}`
}

function formatDetail(
  label: string,
  translations: Record<string, string>,
  value: unknown,
) {
  return value == null || value === "UNKNOWN"
    ? null
    : `${label} : ${formatEnum(translations)(value)?.toLowerCase()}`
}

function toArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}
