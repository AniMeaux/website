import { UserGroup } from "@animeaux/prisma/server"
import type { zu } from "@animeaux/zod-utils"
import type { ActionFunctionArgs } from "@remix-run/node"
import { json } from "@remix-run/node"

import { db } from "#i/core/db.server.js"
import { NotFoundError } from "#i/core/errors.server.js"
import { Routes } from "#i/core/navigation.js"
import { badRequest, notFound } from "#i/core/response.server.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import { InvalidAbsenceError } from "#i/foster-families/absences/db.server.js"
import type { AbsenceErrors } from "#i/foster-families/absences/form-data.js"
import { AbsenceFormData } from "#i/foster-families/absences/form-data.js"
import { AvailabilityFormData } from "#i/foster-families/action-form-data.js"
import { InvalidAvailabilityDateError } from "#i/foster-families/db.server.js"
import { ExclusiveWithoutAnimalError } from "#i/foster-families/exclusivity.server.js"

import { ActionFormData } from "./action-form-data.js"
import { routeParamsSchema } from "./route-params.js"

type ActionData = {
  absenceErrors?: AbsenceErrors
  errors?: zu.inferFlattenedErrors<typeof AvailabilityFormData.schema>
  redirectTo?: string
}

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

  const { id } = paramsResult.data
  const rawFormData = await request.formData()
  const formData = ActionFormData.safeParse(rawFormData)
  if (!formData.success) {
    throw badRequest()
  }

  const { absenceId, action } = formData.data

  try {
    switch (action) {
      case "SET_AVAILABILITY": {
        return await setAvailability(id, rawFormData, currentUser)
      }

      case "ADD_ABSENCE":
      case "UPDATE_ABSENCE": {
        const absence = AbsenceFormData.safeParse(rawFormData)
        if (!absence.success) {
          return json<ActionData>(
            { absenceErrors: absence.error.flatten().fieldErrors },
            { status: 400 },
          )
        }

        if (action === "ADD_ABSENCE") {
          await db.fosterFamily.absence.create(id, absence.data, currentUser)
        } else {
          await db.fosterFamily.absence.update(
            id,
            assertAbsenceId(absenceId),
            absence.data,
            currentUser,
          )
        }

        return json<ActionData>({})
      }

      case "DELETE_ABSENCE": {
        await db.fosterFamily.absence.delete(
          id,
          assertAbsenceId(absenceId),
          currentUser,
        )

        return json<ActionData>({})
      }

      default: {
        throw new Error(action satisfies never)
      }
    }
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw notFound()
    }

    if (error instanceof InvalidAbsenceError) {
      return json<ActionData>(
        { absenceErrors: { [error.key]: [error.message] } },
        { status: 400 },
      )
    }

    throw error
  }
}

async function setAvailability(
  id: string,
  rawFormData: FormData,
  currentUser: { id: string },
) {
  const formData = AvailabilityFormData.safeParse(rawFormData)
  if (!formData.success) {
    return json<ActionData>(
      { errors: formData.error.flatten() },
      { status: 400 },
    )
  }

  try {
    await db.fosterFamily.update(
      id,
      {
        availability: formData.data.availability,
        availabilityExpirationDate:
          formData.data.availabilityExpirationDate ?? null,
        exclusivityReason: formData.data.exclusivityReason || null,
        emergencies:
          formData.data.emergencies ===
          AvailabilityFormData.schema.shape.emergencies.Enum.YES,
      },
      currentUser,
    )
  } catch (error) {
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
    redirectTo: Routes.fosterFamilies.id(id).toString(),
  })
}

function assertAbsenceId(absenceId: undefined | string) {
  if (absenceId == null) {
    throw badRequest()
  }

  return absenceId
}
