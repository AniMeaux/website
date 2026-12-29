import { UserGroup } from "@animeaux/prisma"
import { zu } from "@animeaux/zod-utils"
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/node"
import { json } from "@remix-run/node"
import { useFetcher, useLoaderData } from "@remix-run/react"

import { BreedNotForSpeciesError } from "#i/animals/profile/db.server.js"
import { ActionFormData, AnimalProfileForm } from "#i/animals/profile/form.js"
import { getAnimalDisplayName } from "#i/animals/profile/name.js"
import { ErrorPage, getErrorTitle } from "#i/core/data-display/error-page.js"
import { db } from "#i/core/db.server.js"
import { NotFoundError } from "#i/core/errors.server.js"
import { Form } from "#i/core/form-elements/form.js"
import { assertIsDefined } from "#i/core/is-defined.server.js"
import { Card } from "#i/core/layout/card.js"
import { PageLayout } from "#i/core/layout/page.js"
import { Routes, useBackIfPossible, useRouteId } from "#i/core/navigation.js"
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
      birthdate: true,
      breed: { select: { id: true, name: true } },
      color: {
        select: {
          id: true,
          mainShade: true,
          markShade: true,
          name: true,
          pattern: true,
        },
      },
      description: true,
      gender: true,
      iCadNumber: true,
      isOkCats: true,
      isOkChildren: true,
      isOkDogs: true,
      name: true,
      species: true,
      status: true,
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
        "Profil",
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
    await db.animal.profile.update(
      paramsResult.data.id,
      {
        species: formData.data.species,
        name: formData.data.name,
        alias: formData.data.alias || null,
        birthdate: formData.data.birthdate,
        breedId: formData.data.breedId || null,
        colorId: formData.data.colorId || null,
        description: formData.data.description || null,
        gender: formData.data.gender,
        iCadNumber: formData.data.iCadNumber || null,
        isOkCats: formData.data.isOkCats,
        isOkChildren: formData.data.isOkChildren,
        isOkDogs: formData.data.isOkDogs,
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

    if (error instanceof BreedNotForSpeciesError) {
      return json<ActionData>(
        {
          errors: {
            formErrors: [],
            fieldErrors: {
              breedId: ["La race n’appartient pas à cette espèce"],
            },
          },
        },
        { status: 400 },
      )
    }

    throw error
  }

  return json<ActionData>({
    redirectTo: Routes.animals.id(paramsResult.data.id).toString(),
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
            <Card.Title>Modifier {animal.name}</Card.Title>
          </Card.Header>

          <Card.Content>
            <AnimalProfileForm
              leaveAction={
                <Form.CancelAction
                  fallbackTo={Routes.animals.id(id).toString()}
                />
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
