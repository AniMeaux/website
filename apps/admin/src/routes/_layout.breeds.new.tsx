import { UserGroup } from "@animeaux/prisma"
import type { zu } from "@animeaux/zod-utils"
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/node"
import { json } from "@remix-run/node"
import { useFetcher } from "@remix-run/react"

import { ActionFormData, BreedForm } from "#i/breeds/form.js"
import { ErrorPage } from "#i/core/data-display/error-page.js"
import { db } from "#i/core/db.server.js"
import { AlreadyExistError } from "#i/core/errors.server.js"
import { PageLayout } from "#i/core/layout/page.js"
import { Routes, useBackIfPossible } from "#i/core/navigation.js"
import { getPageTitle } from "#i/core/page-title.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"

export async function loader({ request }: LoaderFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [UserGroup.ADMIN])

  return new Response("Ok")
}

export const meta: MetaFunction = () => {
  return [{ title: getPageTitle("Nouvelle race") }]
}

type ActionData = {
  redirectTo?: string
  errors?: zu.inferFlattenedErrors<typeof ActionFormData.schema>
}

export async function action({ request }: ActionFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [UserGroup.ADMIN])

  const formData = ActionFormData.safeParse(await request.formData())
  if (!formData.success) {
    return json<ActionData>(
      { errors: formData.error.flatten() },
      { status: 400 },
    )
  }

  try {
    await db.breed.create({
      name: formData.data.name,
      species: formData.data.species,
    })
  } catch (error) {
    if (error instanceof AlreadyExistError) {
      return json<ActionData>(
        {
          errors: {
            formErrors: ["Cette race existe déjà."],
            fieldErrors: {},
          },
        },
        { status: 400 },
      )
    }

    throw error
  }

  return json<ActionData>({ redirectTo: Routes.breeds.toString() })
}

export function ErrorBoundary() {
  return <ErrorPage />
}

export default function Route() {
  const fetcher = useFetcher<typeof action>()
  useBackIfPossible({ fallbackRedirectTo: fetcher.data?.redirectTo })

  return (
    <PageLayout.Root>
      <PageLayout.Header.Root className="flex flex-col gap-2">
        <PageLayout.Header.BackLink to={Routes.breeds.toString()}>
          Races
        </PageLayout.Header.BackLink>

        <PageLayout.Header.Title>Nouvelle race</PageLayout.Header.Title>
      </PageLayout.Header.Root>

      <PageLayout.Content>
        <BreedForm
          cancelFallbackTo={Routes.breeds.toString()}
          fetcher={fetcher}
        />
      </PageLayout.Content>
    </PageLayout.Root>
  )
}
