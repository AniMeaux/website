import { UserGroup } from "@animeaux/prisma/server"
import type { zu } from "@animeaux/zod-utils"
import type { ActionFunctionArgs } from "@remix-run/node"
import { json } from "@remix-run/node"

import { db } from "#i/core/db.server.js"
import { EmailAlreadyUsedError, NotFoundError } from "#i/core/errors.server.js"
import { Routes } from "#i/core/navigation.js"
import { notFound } from "#i/core/response.server.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import { ActionFormDataForUpdate } from "#i/foster-families/action-form-data.js"
import {
  InvalidAvailabilityDateError,
  MissingSpeciesAlreadyPresentError,
  MissingSpeciesToHostError,
} from "#i/foster-families/db.server.js"
import { ExclusiveWithoutAnimalError } from "#i/foster-families/exclusivity.server.js"

import { routeParamsSchema } from "./route-params.js"

export async function action({ request, params }: ActionFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { id: true, groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
  ])

  const paramsResult = routeParamsSchema.safeParse(params)
  if (!paramsResult.success) {
    throw notFound()
  }

  const rawFormData = await request.formData()
  const formData = ActionFormDataForUpdate.safeParse(rawFormData)
  if (!formData.success) {
    return json<ActionData>(
      { errors: formData.error.flatten() },
      { status: 400 },
    )
  }

  try {
    await db.fosterFamily.update(
      paramsResult.data.id,
      {
        address: formData.data.address,
        agesToHost: formData.data.agesToHost,
        careToProvide: formData.data.careToProvide,
        durationsToHost: formData.data.durationsToHost,
        familyAnimals: formData.data.familyAnimals,
        gendersToHost: formData.data.gendersToHost,
        hasBalcony: formData.data.hasBalcony,
        hasFamilyAnimals: formData.data.hasFamilyAnimals,
        hasSecuredWindows: formData.data.hasSecuredWindows,
        hasSupplyAccess: formData.data.hasSupplyAccess,
        hasVehicle: formData.data.hasVehicle,
        hasVetAccess: formData.data.hasVetAccess,
        hasChildren: formData.data.hasChildren,
        temperamentsToHost: formData.data.temperamentsToHost,
        type: formData.data.type,
        childrenBirthYears: formData.data.childrenBirthYears,
        surface: formData.data.surface ?? null,
        emergencies:
          formData.data.emergencies ===
          ActionFormDataForUpdate.schema.shape.emergencies.Enum.YES,
        availability: formData.data.availability,
        availabilityExpirationDate:
          formData.data.availabilityExpirationDate ?? null,
        exclusivityReason: formData.data.exclusivityReason || null,
        city: formData.data.city,
        comments: formData.data.comments || null,
        displayName: formData.data.displayName,
        email: formData.data.email,
        garden: formData.data.garden,
        housing: formData.data.housing,
        phone: formData.data.phone,
        preVisitDate: formData.data.preVisitDate ?? null,
        preVisitExternalName: formData.data.preVisitExternalName || null,
        preVisitType: formData.data.preVisitType ?? null,
        preVisitUserId: formData.data.preVisitUserId ?? null,
        speciesAlreadyPresent: formData.data.speciesAlreadyPresent,
        speciesToHost: formData.data.speciesToHost,
        zipCode: formData.data.zipCode,
      },
      currentUser,
    )
  } catch (error) {
    if (error instanceof NotFoundError) {
      return json<ActionData>(
        {
          errors: {
            formErrors: ["La famille d’accueil est introuvable."],
            fieldErrors: {},
          },
        },
        { status: 404 },
      )
    }

    if (error instanceof EmailAlreadyUsedError) {
      return json<ActionData>(
        {
          errors: {
            formErrors: [],
            fieldErrors: { email: ["L’email est déjà utilisé"] },
          },
        },
        { status: 400 },
      )
    }

    if (error instanceof MissingSpeciesToHostError) {
      return json<ActionData>(
        {
          errors: {
            formErrors: [],
            fieldErrors: {
              speciesToHost: ["Veuillez choisir au moins une espèces"],
            },
          },
        },
        { status: 400 },
      )
    }

    if (error instanceof MissingSpeciesAlreadyPresentError) {
      return json<ActionData>(
        {
          errors: {
            formErrors: [],
            fieldErrors: {
              speciesAlreadyPresent: ["Veuillez choisir au moins une espèce"],
            },
          },
        },
        { status: 400 },
      )
    }

    if (error instanceof ExclusiveWithoutAnimalError) {
      return json<ActionData>(
        {
          errors: {
            formErrors: [
              "Une famille d’accueil sans animal accueilli ne peut pas être exclusive.",
            ],
            fieldErrors: {},
          },
        },
        { status: 400 },
      )
    }

    if (error instanceof InvalidAvailabilityDateError) {
      return json<ActionData>(
        {
          errors: {
            formErrors: [],
            fieldErrors: {
              availabilityExpirationDate: ["Veuillez choisir une date à venir"],
            },
          },
        },
        { status: 400 },
      )
    }

    throw error
  }

  return json<ActionData>({
    redirectTo: Routes.fosterFamilies.id(paramsResult.data.id).toString(),
  })
}

type ActionData = {
  redirectTo?: string
  errors?: zu.inferFlattenedErrors<typeof ActionFormDataForUpdate.schema>
}
