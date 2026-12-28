import { UserGroup } from "@animeaux/prisma"
import type { zu } from "@animeaux/zod-utils"
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/node"
import { json } from "@remix-run/node"
import { useFetcher } from "@remix-run/react"

import { ErrorPage } from "#i/core/data-display/error-page.js"
import { db } from "#i/core/db.server.js"
import { Card } from "#i/core/layout/card.js"
import { PageLayout } from "#i/core/layout/page.js"
import { Routes, useBackIfPossible } from "#i/core/navigation.js"
import { getPageTitle } from "#i/core/page-title.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import {
  InvalidPublicationDateError,
  UrlAlreadyUsedError,
} from "#i/press-articles/db.server.js"
import { ActionFormData, PressArticleForm } from "#i/press-articles/form.js"

export async function loader({ request }: LoaderFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [UserGroup.ADMIN])

  return new Response("Ok")
}

export const meta: MetaFunction = () => {
  return [{ title: getPageTitle("Nouvel article de presse") }]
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
    await db.pressArticle.create({
      image: formData.data.image || null,
      publicationDate: formData.data.publicationDate,
      publisherName: formData.data.publisherName,
      title: formData.data.title,
      url: formData.data.url,
    })
  } catch (error) {
    if (error instanceof UrlAlreadyUsedError) {
      return json<ActionData>(
        {
          errors: {
            formErrors: [],
            fieldErrors: { url: ["Cet article de press a déjà été ajouté"] },
          },
        },
        { status: 400 },
      )
    }

    if (error instanceof InvalidPublicationDateError) {
      return json<ActionData>(
        {
          errors: {
            formErrors: [],
            fieldErrors: {
              publicationDate: [
                "La date de publication doit être antérieure à aujourd’hui.",
              ],
            },
          },
        },
        { status: 400 },
      )
    }

    throw error
  }

  return json<ActionData>({ redirectTo: Routes.pressArticles.toString() })
}

export function ErrorBoundary() {
  return <ErrorPage />
}

export default function Route() {
  const fetcher = useFetcher<typeof action>()
  useBackIfPossible({ fallbackRedirectTo: fetcher.data?.redirectTo })

  return (
    <PageLayout.Root>
      <PageLayout.Content className="flex flex-col items-center">
        <Card className="w-full md:max-w-150">
          <Card.Header>
            <Card.Title>Nouvel article de presse</Card.Title>
          </Card.Header>

          <Card.Content>
            <PressArticleForm
              cancelFallbackTo={Routes.pressArticles.toString()}
              fetcher={fetcher}
            />
          </Card.Content>
        </Card>
      </PageLayout.Content>
    </PageLayout.Root>
  )
}
