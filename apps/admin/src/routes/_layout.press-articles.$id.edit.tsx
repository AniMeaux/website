import { UserGroup } from "@animeaux/prisma"
import { zu } from "@animeaux/zod-utils"
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/node"
import { json } from "@remix-run/node"
import { useFetcher, useLoaderData } from "@remix-run/react"

import { ErrorPage, getErrorTitle } from "#i/core/data-display/error-page.js"
import { db } from "#i/core/db.server.js"
import { NotFoundError } from "#i/core/errors.server.js"
import { assertIsDefined } from "#i/core/is-defined.server.js"
import { PageLayout } from "#i/core/layout/page.js"
import { Routes, useBackIfPossible } from "#i/core/navigation.js"
import { getPageTitle } from "#i/core/page-title.js"
import { prisma } from "#i/core/prisma.server.js"
import { notFound } from "#i/core/response.server.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import {
  InvalidPublicationDateError,
  UrlAlreadyUsedError,
} from "#i/press-articles/db.server.js"
import { ActionFormData, PressArticleForm } from "#i/press-articles/form.js"

const ParamsSchema = zu.object({
  id: zu.string().uuid(),
})

export async function loader({ request, params }: LoaderFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [UserGroup.ADMIN])

  const paramsResult = ParamsSchema.safeParse(params)
  if (!paramsResult.success) {
    throw notFound()
  }

  const pressArticle = await prisma.pressArticle.findUnique({
    where: { id: paramsResult.data.id },
    select: {
      image: true,
      publicationDate: true,
      publisherName: true,
      title: true,
      url: true,
    },
  })

  assertIsDefined(pressArticle)

  return json({ pressArticle })
}

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  if (data?.pressArticle == null) {
    return [{ title: getPageTitle(getErrorTitle(404)) }]
  }

  return [{ title: getPageTitle(`Modifier ${data.pressArticle.title}`) }]
}

type ActionData = {
  redirectTo?: string
  errors?: zu.inferFlattenedErrors<typeof ActionFormData.schema>
}

export async function action({ request, params }: ActionFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [UserGroup.ADMIN])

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
    await db.pressArticle.update(paramsResult.data.id, {
      image: formData.data.image || null,
      publicationDate: formData.data.publicationDate,
      publisherName: formData.data.publisherName,
      title: formData.data.title,
      url: formData.data.url,
    })
  } catch (error) {
    if (error instanceof NotFoundError) {
      return json<ActionData>(
        {
          errors: {
            formErrors: ["L’article de presse est introuvable."],
            fieldErrors: {},
          },
        },
        { status: 404 },
      )
    }

    if (error instanceof UrlAlreadyUsedError) {
      return json<ActionData>(
        {
          errors: {
            formErrors: [],
            fieldErrors: { url: ["Cet article de presse a déjà été ajouté"] },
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
  const { pressArticle } = useLoaderData<typeof loader>()
  const fetcher = useFetcher<typeof action>()
  useBackIfPossible({ fallbackRedirectTo: fetcher.data?.redirectTo })

  return (
    <PageLayout.Root>
      <PageLayout.Header.Root className="flex flex-col gap-2">
        <PageLayout.Header.BackLink to={Routes.pressArticles.toString()}>
          Articles de presse
        </PageLayout.Header.BackLink>

        <PageLayout.Header.Title>Modifier l’article</PageLayout.Header.Title>
      </PageLayout.Header.Root>

      <PageLayout.Content>
        <PressArticleForm
          cancelFallbackTo={Routes.pressArticles.toString()}
          defaultPressArticle={pressArticle}
          fetcher={fetcher}
        />
      </PageLayout.Content>
    </PageLayout.Root>
  )
}
