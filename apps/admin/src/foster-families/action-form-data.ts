import { FormDataDelegate } from "@animeaux/form-data"
import {
  FosterFamilyAge,
  FosterFamilyAnswer,
  FosterFamilyAvailability,
  FosterFamilyCare,
  FosterFamilyDuration,
  FosterFamilyGarden,
  FosterFamilyHousing,
  FosterFamilyPreVisitType,
  FosterFamilyTemperament,
  FosterFamilyType,
  Gender,
  ScreeningResult,
  Species,
} from "@animeaux/prisma"
import { zu } from "@animeaux/zod-utils"
import { DateTime } from "luxon"

const SURFACE_ERROR = "Veuillez entrer une surface valide"
const BIRTH_YEAR_ERROR = "Veuillez entrer une année de naissance valide"
const CHILD_ERROR =
  "Veuillez choisir une année de naissance ou retirer l’enfant"
const MIN_BIRTH_YEAR = 1950

const familyAnimalSchema = zu.object({
  birthYear: zu
    .text(
      zu.coerce
        .number({ invalid_type_error: BIRTH_YEAR_ERROR })
        .int(BIRTH_YEAR_ERROR)
        .min(MIN_BIRTH_YEAR, BIRTH_YEAR_ERROR)
        .refine((year) => year <= DateTime.now().year, BIRTH_YEAR_ERROR)
        .optional(),
    )
    .transform((birthYear) => birthYear ?? null),
  gender: zu.nativeEnum(Gender, {
    errorMap: () => ({ message: "Veuillez choisir un genre" }),
  }),
  isSterilized: zu.nativeEnum(FosterFamilyAnswer),
  isVaccinated: zu.nativeEnum(FosterFamilyAnswer),
  screeningFelv: zu.nativeEnum(ScreeningResult),
  screeningFiv: zu.nativeEnum(ScreeningResult),
  species: zu.nativeEnum(Species, {
    errorMap: () => ({ message: "Veuillez choisir une espèce" }),
  }),
})

const actionSchema = zu.object({
  address: zu.string().trim().min(1, "Veuillez entrer une adresse"),
  agesToHost: zu.repeatable(zu.nativeEnum(FosterFamilyAge).array()),
  availability: zu.nativeEnum(FosterFamilyAvailability),
  availabilityExpirationDate: zu.text(
    zu.coerce
      .date({ invalid_type_error: "Veuillez entrer une date valide" })
      .optional(),
  ),
  careToProvide: zu.repeatable(zu.nativeEnum(FosterFamilyCare).array()),
  city: zu.string().trim().min(1, "Veuillez choisir une ville"),
  comments: zu.string().trim(),
  displayName: zu.string().trim().min(1, "Veuillez entrer un nom"),
  durationsToHost: zu.repeatable(zu.nativeEnum(FosterFamilyDuration).array()),
  email: zu.string().email("Veuillez entrer un email valide"),
  emergencies: zu.enum(["YES", "NO"]),
  exclusivityReason: zu.string().trim().optional(),
  familyAnimals: zu.preprocess(parseJson, familyAnimalSchema.array()),
  garden: zu.nativeEnum(FosterFamilyGarden),
  gendersToHost: zu.repeatable(zu.nativeEnum(Gender).array()),
  hasBalcony: zu.nativeEnum(FosterFamilyAnswer),
  hasFamilyAnimals: zu.nativeEnum(FosterFamilyAnswer),
  hasSecuredWindows: zu.nativeEnum(FosterFamilyAnswer),
  hasSupplyAccess: zu.nativeEnum(FosterFamilyAnswer),
  hasVehicle: zu.nativeEnum(FosterFamilyAnswer),
  hasVetAccess: zu.nativeEnum(FosterFamilyAnswer),
  hasChildren: zu.nativeEnum(FosterFamilyAnswer),
  housing: zu.nativeEnum(FosterFamilyHousing),
  phone: zu
    .string()
    .trim()
    .regex(/^\+?[\s\d]+$/, "Veuillez entrer un numéro de téléphone valide"),
  preVisitDate: zu.text(
    zu.coerce
      .date({ invalid_type_error: "Veuillez entrer une date valide" })
      .optional(),
  ),
  preVisitExternalName: zu.string().trim().optional(),
  preVisitType: zu.nativeEnum(FosterFamilyPreVisitType).optional(),
  preVisitUserId: zu.string().uuid().optional(),
  speciesAlreadyPresent: zu.repeatable(zu.nativeEnum(Species).array()),
  speciesToHost: zu.repeatable(zu.nativeEnum(Species).array()),
  surface: zu.text(
    zu.coerce
      .number({ invalid_type_error: SURFACE_ERROR })
      .int(SURFACE_ERROR)
      .min(1, SURFACE_ERROR)
      .max(100_000, SURFACE_ERROR)
      .optional(),
  ),
  temperamentsToHost: zu.repeatable(
    zu.nativeEnum(FosterFamilyTemperament).array(),
  ),
  type: zu.nativeEnum(FosterFamilyType),
  childrenBirthYears: zu.repeatable(
    zu
      .text(
        zu.coerce
          .number({ invalid_type_error: CHILD_ERROR })
          .int(CHILD_ERROR)
          .min(MIN_BIRTH_YEAR, CHILD_ERROR)
          .refine((year) => year <= DateTime.now().year, CHILD_ERROR),
      )
      .array(),
  ),
  zipCode: zu
    .string()
    .trim()
    .regex(/^\d{5}$/, "Veuillez entrer un code postal valide"),
})

export const ActionFormData = FormDataDelegate.create(actionSchema)

export const ActionFormDataForUpdate = FormDataDelegate.create(
  actionSchema.omit({ availability: true, comments: true }).extend({
    availability: actionSchema.shape.availability.optional(),
  }),
)

export const AvailabilityFormData = FormDataDelegate.create(
  ActionFormDataForUpdate.schema.pick({
    availability: true,
    availabilityExpirationDate: true,
    emergencies: true,
    exclusivityReason: true,
  }),
)

/** `FormDataDelegate` only supports flat values. */
function parseJson(value: unknown) {
  if (typeof value !== "string") {
    return value
  }

  try {
    return JSON.parse(value)
  } catch (_error) {
    return undefined
  }
}
