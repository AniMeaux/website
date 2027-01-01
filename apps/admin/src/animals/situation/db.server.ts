import { ADOPTABLE_ANIMAL_STATUS } from "@animeaux/core"
import type { Animal, AnimalDraft, Prisma } from "@animeaux/prisma/server"
import { Status, UserGroup } from "@animeaux/prisma/server"
import { redirect } from "@remix-run/node"

import { ActivityAction } from "#i/activity/action.js"
import { Activity } from "#i/activity/db.server.js"
import { ActivityResource } from "#i/activity/resource.js"
import { isAdoptionOptionUnknown } from "#i/animals/adoption.js"
import type {
  AnimalDraftHealth,
  AnimalDraftHealthWithDiet,
  NullableDraftHealth,
} from "#i/animals/health/db.server.js"
import {
  normalizeDraftHealth,
  validatePastDates,
} from "#i/animals/health/db.server.js"
import {
  createDietUpsert,
  validateDiet,
} from "#i/animals/situation/diet.server.js"
import { ACTIVE_ANIMAL_STATUS } from "#i/animals/status.js"
import { NotFoundError } from "#i/core/errors.server.js"
import { Routes } from "#i/core/navigation.js"
import { prisma } from "#i/core/prisma.server.js"
import {
  archiveIfReleased,
  assertAcceptsNewAnimal,
} from "#i/foster-families/exclusivity.server.js"

type SituationKeys =
  | "adoptionDate"
  | "adoptionOption"
  | "fosterFamilyId"
  | "freeCity"
  | "freeComment"
  | "managerId"
  | "pickUpDate"
  | "pickUpLocation"
  | "pickUpReason"
  | "status"

export type AnimalSituation = Pick<Animal, SituationKeys>
type AnimalDraftSituation = Pick<AnimalDraft, SituationKeys>
type AnimalDraftComments = Pick<AnimalDraft, "comments">

export class MissingAdoptionDateError extends Error {}
export class MissingAdoptionOptionError extends Error {}
export class MissingManagerError extends Error {}
export class MissingPickUpLocationError extends Error {}
export class NotAdoptableError extends Error {}
export class NotManagerError extends Error {}

export class AnimalSituationDbDelegate {
  async update(
    id: Animal["id"],
    data: AnimalSituation,
    currentUser: { id: string },
  ) {
    await prisma.$transaction(async (prisma) => {
      const currentAnimal = await prisma.animal.findUnique({ where: { id } })

      if (currentAnimal == null) {
        throw new NotFoundError()
      }

      await this.validate(prisma, data, currentAnimal)
      this.normalize(data, currentAnimal)

      const newAnimal = await prisma.animal.update({
        where: { id },
        data: {
          ...data,
          // A request only makes sense while the animal can be adopted.
          hasPendingRequest:
            currentAnimal.hasPendingRequest &&
            ADOPTABLE_ANIMAL_STATUS.includes(data.status),
        },
      })

      if (
        currentAnimal.fosterFamilyId != null &&
        currentAnimal.fosterFamilyId !== newAnimal.fosterFamilyId
      ) {
        await archiveIfReleased(
          prisma,
          currentAnimal.fosterFamilyId,
          currentUser,
        )
      }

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

  async setHasPendingRequest(
    id: Animal["id"],
    hasPendingRequest: boolean,
    currentUser: { id: string },
  ) {
    await prisma.$transaction(async (prisma) => {
      const currentAnimal = await prisma.animal.findUnique({ where: { id } })

      if (currentAnimal == null) {
        throw new NotFoundError()
      }

      if (
        hasPendingRequest &&
        !ADOPTABLE_ANIMAL_STATUS.includes(currentAnimal.status)
      ) {
        throw new NotAdoptableError()
      }

      const newAnimal = await prisma.animal.update({
        where: { id },
        data: { hasPendingRequest },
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

  async updateDraft(
    ownerId: AnimalDraft["ownerId"],
    situation: AnimalSituation & AnimalDraftComments,
    { diet, ...health }: AnimalDraftHealthWithDiet,
  ) {
    await prisma.$transaction(async (prisma) => {
      await this.validate(prisma, situation)
      validateDiet(diet)
      this.normalize(situation)
      normalizeDraftHealth(health)
      validatePastDates(health)

      await prisma.animalDraft.update({
        where: { ownerId },
        data: { ...situation, ...health, diet: createDietUpsert(diet) },
      })
    })
  }

  async validate(
    prisma: Prisma.TransactionClient,
    newData: AnimalSituation,
    currentData?: null | Pick<
      AnimalSituation,
      | "adoptionOption"
      | "fosterFamilyId"
      | "managerId"
      | "pickUpLocation"
      | "status"
    >,
  ) {
    if (newData.status === Status.ADOPTED) {
      if (newData.adoptionDate == null) {
        throw new MissingAdoptionDateError()
      }
      if (newData.adoptionOption == null) {
        throw new MissingAdoptionOptionError()
      }

      // Allow old animals (adopted without a known option) to be updated
      // without setting one. But we can't use it for new adoptions.
      if (
        isAdoptionOptionUnknown(newData) &&
        (currentData == null || !isAdoptionOptionUnknown(currentData))
      ) {
        throw new MissingAdoptionOptionError()
      }
    }

    if (newData.managerId == null) {
      // Allow old animals (without a manager) to be updated without setting
      // one. But we can't unset a manager.
      if (currentData == null || currentData.managerId != null) {
        throw new MissingManagerError()
      }
    } else {
      // Only check the manager if it has changed.
      // They could have changed groups or been blocked but we still want to be
      // able to update the animal.
      if (newData.managerId !== currentData?.managerId) {
        const manager = await prisma.user.findFirst({
          where: {
            id: newData.managerId,
            isDisabled: false,
            groups: { has: UserGroup.ANIMAL_MANAGER },
          },
        })

        if (manager == null) {
          throw new NotManagerError()
        }
      }
    }

    // Allow old animals (without a pick up location) to be updated without
    // setting one. But we can't unset a pick up location.
    if (
      newData.pickUpLocation == null &&
      (currentData == null || currentData?.pickUpLocation != null)
    ) {
      throw new MissingPickUpLocationError()
    }

    // Animals already hosted stay. Other statuses have no foster family, see
    // `normalize`.
    if (
      newData.fosterFamilyId != null &&
      newData.fosterFamilyId !== currentData?.fosterFamilyId &&
      ACTIVE_ANIMAL_STATUS.includes(newData.status)
    ) {
      await assertAcceptsNewAnimal(prisma, newData.fosterFamilyId)
    }
  }

  normalize(
    data: AnimalSituation,
    currentData?: null | Pick<AnimalSituation, "freeCity" | "freeComment">,
  ) {
    if (data.status !== Status.ADOPTED) {
      data.adoptionDate = null
      data.adoptionOption = null
    }

    // The location can only be edited for free animals. Keep the known one when
    // the status changes, as it is part of the history of the animal.
    if (data.status !== Status.FREE) {
      data.freeCity = currentData?.freeCity ?? null
      data.freeComment = currentData?.freeComment ?? null
    }

    if (!ACTIVE_ANIMAL_STATUS.includes(data.status)) {
      data.fosterFamilyId = null
    }
  }

  async assertDraftIsValid(
    draft?: null | (AnimalDraftSituation & NullableDraftHealth),
  ) {
    if (!this.draftHasSituation(draft)) {
      throw redirect(Routes.animals.new.situation.toString())
    }

    try {
      await this.validate(prisma, draft)
    } catch (_error) {
      throw redirect(Routes.animals.new.situation.toString())
    }
  }

  draftHasSituation(
    draft?: null | (AnimalDraftSituation & NullableDraftHealth),
  ): draft is AnimalSituation & AnimalDraftHealth {
    return (
      draft != null &&
      draft.diagnosis != null &&
      draft.isSterilizationMandatory != null &&
      draft.isSterilized != null &&
      draft.isVaccinationMandatory != null &&
      draft.managerId != null &&
      draft.pickUpDate != null &&
      draft.pickUpLocation != null &&
      draft.pickUpReason != null &&
      draft.screeningFelv != null &&
      draft.screeningFiv != null &&
      draft.status != null
    )
  }
}
