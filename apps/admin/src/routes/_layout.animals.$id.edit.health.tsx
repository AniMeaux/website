import { UserGroup } from "@animeaux/prisma"
import { zu } from "@animeaux/zod-utils"
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/node"
import { json } from "@remix-run/node"
import { useFetcher, useLoaderData } from "@remix-run/react"

import {
  FutureDateError,
  MissingNextVaccinationError,
} from "#i/animals/health/db.server.js"
import {
  ActionFormData,
  getHealthDetailsFromFormData,
  getHealthFromFormData,
} from "#i/animals/health/fields.js"
import { AnimalHealthForm } from "#i/animals/health/form.js"
import { getAnimalHealthTabPath } from "#i/animals/health/tab.js"
import { getAnimalDisplayName } from "#i/animals/profile/name.js"
import {
  ANIMAL_DIET_SELECT,
  InvalidDietEndDateError,
  MissingDietFoodError,
} from "#i/animals/situation/diet.server.js"
import { ErrorPage, getErrorTitle } from "#i/core/data-display/error-page.js"
import { db } from "#i/core/db.server.js"
import { NotFoundError } from "#i/core/errors.server.js"
import { Form } from "#i/core/form-elements/form.js"
import { assertIsDefined } from "#i/core/is-defined.server.js"
import { Card } from "#i/core/layout/card.js"
import { PageLayout } from "#i/core/layout/page.js"
import { useBackIfPossible, useRouteId } from "#i/core/navigation.js"
import { getPageTitle } from "#i/core/page-title.js"
import { prisma } from "#i/core/prisma.server.js"
import { notFound } from "#i/core/response.server.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"

const ParamsSchema = zu.object({
  id: zu.string().uuid(),
})

export async function loader({ request, params }: LoaderFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
  ])

  const paramsResult = ParamsSchema.safeParse(params)
  if (!paramsResult.success) {
    throw notFound()
  }

  const animal = await prisma.animal.findUnique({
    where: { id: paramsResult.data.id },
    select: {
      alias: true,
      diagnosis: true,
      diagnosisDate: true,
      diagnosisVeterinarian: true,
      diet: { select: ANIMAL_DIET_SELECT },
      gender: true,
      isSterilizationDateUnknown: true,
      isSterilizationMandatory: true,
      isSterilized: true,
      isVaccinationMandatory: true,
      lastDewormingDate: true,
      lastDewormingProduct: true,
      lastFleaTreatmentDate: true,
      lastFleaTreatmentProduct: true,
      lastVaccinationDate: true,
      name: true,
      nextVaccinationDate: true,
      screeningFelv: true,
      screeningFelvDate: true,
      screeningFiv: true,
      screeningFivDate: true,
      species: true,
      sterilizationDate: true,
    },
  })

  assertIsDefined(animal)

  return json({ animal })
}

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  const animal = data?.animal
  if (animal == null) {
    return [{ title: getPageTitle(getErrorTitle(404)) }]
  }

  return [
    {
      title: getPageTitle([
        `Modifier ${getAnimalDisplayName(animal)}`,
        "Santé",
      ]),
    },
  ]
}

type ActionData = {
  redirectTo?: string
  errors?: zu.inferFlattenedErrors<typeof ActionFormData.schema>
}

export async function action({ request, params }: ActionFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { id: true, groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
  ])

  const paramsResult = ParamsSchema.safeParse(params)
  if (!paramsResult.success) {
    throw notFound()
  }

  const formData = ActionFormData.safeParse(await request.formData())
  if (!formData.success) {
    return json<ActionData>(
      { errors: formData.error.flatten() },
      { status: 400 },
    )
  }

  try {
    await db.animal.health.update(
      paramsResult.data.id,
      {
        ...getHealthFromFormData(formData.data),
        ...getHealthDetailsFromFormData(formData.data),
      },
      currentUser,
    )
  } catch (error) {
    if (error instanceof NotFoundError) {
      return json<ActionData>(
        {
          errors: {
            formErrors: ["L’animal est introuvable."],
            fieldErrors: {},
          },
        },
        { status: 404 },
      )
    }

    if (error instanceof FutureDateError) {
      return json<ActionData>(
        {
          errors: {
            formErrors: [],
            fieldErrors: Object.fromEntries(
              error.keys.map((key) => [
                key,
                ["Veuillez entrer une date passée ou celle du jour"],
              ]),
            ),
          },
        },
        { status: 400 },
      )
    }

    if (error instanceof MissingNextVaccinationError) {
      return json<ActionData>(
        {
          errors: {
            formErrors: [],
            fieldErrors: {
              nextVaccinationDate: ["Veuillez entrer une date"],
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

  return json<ActionData>({
    redirectTo: getAnimalHealthTabPath(paramsResult.data.id),
  })
}

export function ErrorBoundary() {
  return <ErrorPage />
}

export default function Route() {
  const id = useRouteId()
  const { animal } = useLoaderData<typeof loader>()
  const fetcher = useFetcher<typeof action>()
  useBackIfPossible({ fallbackRedirectTo: fetcher.data?.redirectTo })

  return (
    <PageLayout.Root>
      <PageLayout.Content className="flex flex-col items-center">
        <Card className="w-full md:max-w-150">
          <Card.Header>
            <Card.Title>Santé de {animal.name}</Card.Title>
          </Card.Header>

          <Card.Content>
            <AnimalHealthForm
              leaveAction={
                <Form.CancelAction fallbackTo={getAnimalHealthTabPath(id)} />
              }
              defaultAnimal={animal}
              fetcher={fetcher}
            />
          </Card.Content>
        </Card>
      </PageLayout.Content>
    </PageLayout.Root>
  )
}
