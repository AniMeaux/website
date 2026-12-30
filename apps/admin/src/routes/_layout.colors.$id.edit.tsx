import { UserGroup } from "@animeaux/prisma"
import { zu } from "@animeaux/zod-utils"
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/node"
import { json } from "@remix-run/node"
import { useFetcher, useLoaderData } from "@remix-run/react"

import { ActionFormData, ColorForm } from "#i/colors/form.js"
import { ErrorPage, getErrorTitle } from "#i/core/data-display/error-page.js"
import { db } from "#i/core/db.server.js"
import { AlreadyExistError } from "#i/core/errors.server.js"
import { assertIsDefined } from "#i/core/is-defined.server.js"
import { PageLayout } from "#i/core/layout/page.js"
import { Routes, useBackIfPossible } from "#i/core/navigation.js"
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

  assertCurrentUserHasGroups(currentUser, [UserGroup.ADMIN])

  const paramsResult = ParamsSchema.safeParse(params)
  if (!paramsResult.success) {
    throw notFound()
  }

  const color = await prisma.color.findUnique({
    where: { id: paramsResult.data.id },
    select: {
      _count: { select: { animals: true } },
      mainShade: true,
      markShade: true,
      name: true,
      pattern: true,
    },
  })

  assertIsDefined(color)

  return json({ color })
}

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  if (data?.color == null) {
    return [{ title: getPageTitle(getErrorTitle(404)) }]
  }

  return [{ title: getPageTitle(`Modifier ${data.color.name}`) }]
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
    await db.color.update(paramsResult.data.id, formData.data)
  } catch (error) {
    if (error instanceof AlreadyExistError) {
      return json<ActionData>(
        {
          errors: {
            formErrors: ["Cette couleur existe déjà."],
            fieldErrors: {},
          },
        },
        { status: 400 },
      )
    }

    throw error
  }

  return json<ActionData>({ redirectTo: Routes.colors.toString() })
}

export function ErrorBoundary() {
  return <ErrorPage />
}

export default function Route() {
  const { color } = useLoaderData<typeof loader>()
  const fetcher = useFetcher<typeof action>()
  useBackIfPossible({ fallbackRedirectTo: fetcher.data?.redirectTo })

  return (
    <PageLayout.Root>
      <PageLayout.Header.Root className="flex flex-col gap-2">
        <PageLayout.Header.BackLink to={Routes.colors.toString()}>
          Couleurs
        </PageLayout.Header.BackLink>

        <PageLayout.Header.Title>Modifier la couleur</PageLayout.Header.Title>
      </PageLayout.Header.Root>

      <PageLayout.Content>
        <ColorForm
          cancelFallbackTo={Routes.colors.toString()}
          animalCount={color._count.animals}
          defaultColor={color}
          fetcher={fetcher}
        />
      </PageLayout.Content>
    </PageLayout.Root>
  )
}
