import { UserGroup } from "@animeaux/prisma"
import type { zu } from "@animeaux/zod-utils"
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/node"
import { json, redirect } from "@remix-run/node"
import { useFetcher, useLoaderData } from "@remix-run/react"

import { AnimalCreationSteps } from "#i/animals/creation-steps.js"
import {
  MissingAdoptionDateError,
  MissingAdoptionOptionError,
  MissingManagerError,
  MissingPickUpLocationError,
  NotManagerError,
} from "#i/animals/situation/db.server.js"
import {
  ANIMAL_DIET_SELECT,
  InvalidDietEndDateError,
  MissingDietFoodError,
} from "#i/animals/situation/diet.server.js"
import {
  ActionFormData,
  AnimalSituationForm,
  getDietFromFormData,
} from "#i/animals/situation/form.js"
import { ErrorPage } from "#i/core/data-display/error-page.js"
import { db } from "#i/core/db.server.js"
import { Form } from "#i/core/form-elements/form.js"
import { Card } from "#i/core/layout/card.js"
import { PageLayout } from "#i/core/layout/page.js"
import { Routes } from "#i/core/navigation.js"
import { getPageTitle } from "#i/core/page-title.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"

export async function loader({ request }: LoaderFunctionArgs) {
  const { draft, ...currentUser } = await db.currentUser.get(request, {
    select: {
      id: true,
      groups: true,
      displayName: true,
      draft: {
        include: {
          diet: { select: ANIMAL_DIET_SELECT },
          fosterFamily: { select: { id: true, displayName: true } },
          manager: { select: { id: true, displayName: true } },
        },
      },
    },
  })

  assertCurrentUserHasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
  ])

  await db.animal.profile.assertDraftIsValid(draft)

  return json({ draft, currentUser })
}

export const meta: MetaFunction = () => {
  return [{ title: getPageTitle(["Nouvel animal", "Situation"]) }]
}

type ActionData = {
  errors?: zu.inferFlattenedErrors<typeof ActionFormData.schema>
}

export async function action({ request }: ActionFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { id: true, groups: true, draft: true },
  })

  assertCurrentUserHasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
  ])

  await db.animal.profile.assertDraftIsValid(currentUser.draft)

  const formData = ActionFormData.safeParse(await request.formData())
  if (!formData.success) {
    return json<ActionData>(
      { errors: formData.error.flatten() },
      { status: 400 },
    )
  }

  try {
    await db.animal.situation.updateDraft(currentUser.id, {
      adoptionDate: formData.data.adoptionDate ?? null,
      adoptionOption: formData.data.adoptionOption ?? null,
      comments: formData.data.comments || null,
      diagnosis: formData.data.diagnosis,
      diet: getDietFromFormData(formData.data),
      fosterFamilyId: formData.data.fosterFamilyId ?? null,
      freeCity: formData.data.freeCity || null,
      freeComment: formData.data.freeComment || null,
      isSterilizationMandatory:
        formData.data.isSterilized !==
        ActionFormData.schema.shape.isSterilized.Enum.NOT_MANDATORY,
      isSterilized:
        formData.data.isSterilized ===
        ActionFormData.schema.shape.isSterilized.Enum.YES,
      isVaccinationMandatory:
        formData.data.vaccination ===
        ActionFormData.schema.shape.vaccination.Enum.MANDATORY,
      managerId: formData.data.managerId ?? null,
      nextVaccinationDate: formData.data.nextVaccinationDate ?? null,
      pickUpDate: formData.data.pickUpDate,
      pickUpLocation: formData.data.pickUpLocation ?? null,
      pickUpReason: formData.data.pickUpReason,
      screeningFelv: formData.data.screeningFelv,
      screeningFiv: formData.data.screeningFiv,
      status: formData.data.status,
    })
  } catch (error) {
    if (error instanceof MissingAdoptionDateError) {
      return json<ActionData>(
        {
          errors: {
            formErrors: [],
            fieldErrors: {
              adoptionDate: ["Veuillez entrer une date"],
            },
          },
        },
        { status: 400 },
      )
    }

    if (error instanceof MissingAdoptionOptionError) {
      return json<ActionData>(
        {
          errors: {
            formErrors: [],
            fieldErrors: {
              adoptionOption: ["Veuillez choisir une option"],
            },
          },
        },
        { status: 400 },
      )
    }

    if (error instanceof MissingManagerError) {
      return json<ActionData>(
        {
          errors: {
            formErrors: [],
            fieldErrors: {
              managerId: ["Veuillez choisir un responsable"],
            },
          },
        },
        { status: 400 },
      )
    }

    if (error instanceof NotManagerError) {
      return json<ActionData>(
        {
          errors: {
            formErrors: [],
            fieldErrors: {
              managerId: [
                "L’utilisateur choisi ne peux pas être un responsable",
              ],
            },
          },
        },
        { status: 400 },
      )
    }

    if (error instanceof MissingPickUpLocationError) {
      return json<ActionData>(
        {
          errors: {
            formErrors: [],
            fieldErrors: {
              pickUpLocation: ["Veuillez choisir un lieu"],
            },
          },
        },
        { status: 400 },
      )
    }

    if (error instanceof MissingDietFoodError) {
      return json<ActionData>(
        {
          errors: {
            formErrors: [],
            fieldErrors: {
              dietFood: ["Veuillez entrer une alimentation"],
            },
          },
        },
        { status: 400 },
      )
    }

    if (error instanceof InvalidDietEndDateError) {
      return json<ActionData>(
        {
          errors: {
            formErrors: [],
            fieldErrors: {
              dietEndDate: ["Veuillez entrer une date après le début"],
            },
          },
        },
        { status: 400 },
      )
    }

    throw error
  }

  throw redirect(Routes.animals.new.pictures.toString())
}

export function ErrorBoundary() {
  return <ErrorPage />
}

export default function Route() {
  const { currentUser, draft } = useLoaderData<typeof loader>()
  const fetcher = useFetcher<typeof action>()

  return (
    <PageLayout.Root>
      <PageLayout.Content className="flex flex-col items-center">
        <Card className="w-full md:max-w-150">
          <Card.Header isVertical>
            <Card.Title>Nouvel animal</Card.Title>
            <AnimalCreationSteps activeStep="situation" />
          </Card.Header>

          <Card.Content>
            <AnimalSituationForm
              leaveAction={
                <Form.PreviousStepAction
                  to={Routes.animals.new.profile.toString()}
                />
              }
              isCreate
              currentUser={currentUser}
              defaultAnimal={draft}
              fetcher={fetcher}
            />
          </Card.Content>
        </Card>
      </PageLayout.Content>
    </PageLayout.Root>
  )
}
