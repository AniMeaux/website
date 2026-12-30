import type { Animal, AnimalDraft } from "@animeaux/prisma/server"
import { Diagnosis, ScreeningResult, Species } from "@animeaux/prisma/server"
import { DateTime } from "luxon"

import { ActivityAction } from "#i/activity/action.js"
import { Activity } from "#i/activity/db.server.js"
import { ActivityResource } from "#i/activity/resource.js"
import type { AnimalDietData } from "#i/animals/situation/diet.server.js"
import {
  ANIMAL_DIET_SELECT,
  createDietUpsert,
  serializeDietForActivity,
  validateDiet,
} from "#i/animals/situation/diet.server.js"
import { NotFoundError } from "#i/core/errors.server.js"
import { prisma } from "#i/core/prisma.server.js"

type DraftHealthKeys =
  | "diagnosis"
  | "isSterilizationDateUnknown"
  | "isSterilizationMandatory"
  | "isSterilized"
  | "isVaccinationMandatory"
  | "nextVaccinationDate"
  | "screeningFelv"
  | "screeningFiv"
  | "sterilizationDate"

const PAST_DATE_KEYS = [
  "diagnosisDate",
  "lastDewormingDate",
  "lastFleaTreatmentDate",
  "lastVaccinationDate",
  "screeningFelvDate",
  "screeningFivDate",
  "sterilizationDate",
] as const

type PastDateKey = (typeof PAST_DATE_KEYS)[number]

type HealthKeys =
  | DraftHealthKeys
  | PastDateKey
  | "diagnosisVeterinarian"
  | "lastDewormingProduct"
  | "lastFleaTreatmentProduct"

type WithDiet = {
  /** `null` when the question was not answered. */
  diet: null | AnimalDietData
}

type AnimalHealth = Pick<Animal, HealthKeys>

/** What is asked when creating an animal. */
export type AnimalDraftHealth = Pick<Animal, DraftHealthKeys>
export type AnimalDraftHealthWithDiet = AnimalDraftHealth & WithDiet
export type NullableDraftHealth = Pick<AnimalDraft, DraftHealthKeys>

export type AnimalTreatment = "DEWORMING" | "FLEA_TREATMENT"

export class MissingNextVaccinationError extends Error {}

export class FutureDateError extends Error {
  constructor(readonly keys: PastDateKey[]) {
    super()
  }
}

export class AnimalHealthDbDelegate {
  async update(
    id: Animal["id"],
    { diet, ...data }: AnimalHealth & WithDiet,
    currentUser: { id: string },
  ) {
    await prisma.$transaction(async (prisma) => {
      const currentAnimal = await prisma.animal.findUnique({
        where: { id },
        include: { diet: { select: ANIMAL_DIET_SELECT } },
      })

      if (currentAnimal == null) {
        throw new NotFoundError()
      }

      this.normalize(data, currentAnimal)
      this.validate(data, currentAnimal)
      validateDiet(diet)

      const newAnimal = await prisma.animal.update({
        where: { id },
        data: { ...data, diet: createDietUpsert(diet) },
        include: { diet: { select: ANIMAL_DIET_SELECT } },
      })

      await Activity.create({
        currentUser,
        action: ActivityAction.Enum.UPDATE,
        resource: ActivityResource.Enum.ANIMAL,
        resourceId: id,
        before: serializeDietForActivity(currentAnimal),
        after: serializeDietForActivity(newAnimal),
      })
    })
  }

  /** Only the last treatment is kept. */
  async setTreatmentGivenToday(
    id: Animal["id"],
    treatment: AnimalTreatment,
    product: string,
    currentUser: { id: string },
  ) {
    // Same format as the dates coming from forms.
    const today = DateTime.now().startOf("day").toJSDate()

    await prisma.$transaction(async (prisma) => {
      const currentAnimal = await prisma.animal.findUnique({ where: { id } })

      if (currentAnimal == null) {
        throw new NotFoundError()
      }

      const newAnimal = await prisma.animal.update({
        where: { id },
        data:
          treatment === "DEWORMING"
            ? { lastDewormingDate: today, lastDewormingProduct: product }
            : {
                lastFleaTreatmentDate: today,
                lastFleaTreatmentProduct: product,
              },
      })

      await Activity.create({
        currentUser,
        action: ActivityAction.Enum.UPDATE,
        resource: ActivityResource.Enum.ANIMAL,
        resourceId: id,
        before: currentAnimal,
        after: newAnimal,
      })
    })
  }

  private validate(
    newData: AnimalHealth,
    currentData: Pick<Animal, "nextVaccinationDate">,
  ) {
    validatePastDates(newData)

    // Once a vaccination date is set, we cannot stop vaccinating the animal.
    if (
      newData.isVaccinationMandatory &&
      newData.nextVaccinationDate == null &&
      currentData.nextVaccinationDate != null
    ) {
      throw new MissingNextVaccinationError()
    }
  }

  /** Details only make sense with a matching answer. */
  private normalize(data: AnimalHealth, { species }: Pick<Animal, "species">) {
    normalizeSterilization(data)
    normalizeVaccination(data)

    if (
      species !== Species.CAT ||
      data.screeningFiv === ScreeningResult.UNKNOWN
    ) {
      data.screeningFivDate = null
    }

    if (
      species !== Species.CAT ||
      data.screeningFelv === ScreeningResult.UNKNOWN
    ) {
      data.screeningFelvDate = null
    }

    if (
      species !== Species.DOG ||
      data.diagnosis === Diagnosis.UNKNOWN ||
      data.diagnosis === Diagnosis.NOT_APPLICABLE
    ) {
      data.diagnosisDate = null
      data.diagnosisVeterinarian = null
    }

    if (data.lastDewormingDate == null) {
      data.lastDewormingProduct = null
    }

    if (data.lastFleaTreatmentDate == null) {
      data.lastFleaTreatmentProduct = null
    }
  }
}

export function validatePastDates(data: Partial<Pick<Animal, PastDateKey>>) {
  const endOfToday = DateTime.now().endOf("day").toJSDate()
  const futureKeys = PAST_DATE_KEYS.filter((key) => {
    const date = data[key]
    return date != null && date > endOfToday
  })

  if (futureKeys.length > 0) {
    throw new FutureDateError(futureKeys)
  }
}

export function normalizeSterilization(
  data: Pick<
    Animal,
    "isSterilizationDateUnknown" | "isSterilized" | "sterilizationDate"
  >,
) {
  if (!data.isSterilized) {
    data.isSterilizationDateUnknown = false
  }

  if (!data.isSterilized || data.isSterilizationDateUnknown) {
    data.sterilizationDate = null
  }
}

export function normalizeVaccination(
  data: Pick<Animal, "isVaccinationMandatory" | "nextVaccinationDate">,
) {
  if (!data.isVaccinationMandatory) {
    data.nextVaccinationDate = null
  }
}
