import { UserGroup } from "@animeaux/prisma/server"
import type { zu } from "@animeaux/zod-utils"
import type { ActionFunctionArgs } from "@remix-run/node"
import { json, redirect } from "@remix-run/node"

import { db } from "#i/core/db.server.js"
import { EmailAlreadyUsedError } from "#i/core/errors.server.js"
import { Routes } from "#i/core/navigation.js"
import { NextSearchParams } from "#i/core/search-params.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import { ActionFormData } from "#i/foster-families/action-form-data.js"
import {
  InvalidAvailabilityDateError,
  MissingSpeciesAlreadyPresentError,
  MissingSpeciesToHostError,
} from "#i/foster-families/db.server.js"
import { ExclusiveWithoutAnimalError } from "#i/foster-families/exclusivity.server.js"

export async function action({ request }: ActionFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { id: true, groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
  ])

  const rawFormData = await request.formData()
  const formData = ActionFormData.safeParse(rawFormData)
  if (!formData.success) {
    return json<ActionData>(
      { errors: formData.error.flatten() },
      { status: 400 },
    )
  }

  try {
    const fosterFamilyId = await db.fosterFamily.create(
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
        availability: formData.data.availability,
        availabilityExpirationDate:
          formData.data.availabilityExpirationDate ?? null,
        city: formData.data.city,
        comments: formData.data.comments || null,
        displayName: formData.data.displayName,
        email: formData.data.email,
        emergencies:
          formData.data.emergencies ===
          ActionFormData.schema.shape.emergencies.Enum.YES,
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

    const url = new URL(request.url)
    const { next } = NextSearchParams.parse(url.searchParams)

    if (next == null) {
      // Redirect instead of going back so we can display the newly created
      // foster family.
      throw redirect(Routes.fosterFamilies.id(fosterFamilyId).toString())
    }

    return json<ActionData>({ redirectTo: next })
  } catch (error) {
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
}

type ActionData = {
  redirectTo?: string
  errors?: zu.inferFlattenedErrors<typeof ActionFormData.schema>
}
