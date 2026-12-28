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
import { EmailAlreadyUsedError, NotFoundError } from "#i/core/errors.server.js"
import { assertIsDefined } from "#i/core/is-defined.server.js"
import { PageLayout } from "#i/core/layout/page.js"
import { Routes, useBackIfPossible, useRouteId } from "#i/core/navigation.js"
import { getPageTitle } from "#i/core/page-title.js"
import { prisma } from "#i/core/prisma.server.js"
import { notFound } from "#i/core/response.server.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import { LockMyselfError } from "#i/users/db.server.js"
import { ActionFormData, UserForm } from "#i/users/form.js"
import { GROUP_TRANSLATION } from "#i/users/groups.js"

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

  const user = await prisma.user.findUnique({
    where: { id: paramsResult.data.id },
    select: { displayName: true, email: true, groups: true },
  })

  assertIsDefined(user)

  return json({ user })
}

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  const user = data?.user
  if (user == null) {
    return [{ title: getPageTitle(getErrorTitle(404)) }]
  }

  return [{ title: getPageTitle(`Modifier ${user.displayName}`) }]
}

type ActionData = {
  redirectTo?: string
  errors?: zu.inferFlattenedErrors<typeof ActionFormData.schema>
}

export async function action({ request, params }: ActionFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { groups: true, id: true },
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
    await db.user.update(
      paramsResult.data.id,
      {
        displayName: formData.data.displayName,
        email: formData.data.email,
        groups: formData.data.groups,
        temporaryPassword: formData.data.temporaryPassword,
      },
      currentUser,
    )
  } catch (error) {
    if (error instanceof NotFoundError) {
      return json<ActionData>(
        {
          errors: {
            formErrors: ["L’utilisateur est introuvable."],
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
            fieldErrors: { email: ["Ce mail est déjà utilisé"] },
          },
        },
        { status: 400 },
      )
    }

    if (error instanceof LockMyselfError) {
      return json<ActionData>(
        {
          errors: {
            formErrors: [],
            fieldErrors: {
              groups: [
                `Vous ne pouvez pas vous retirer du groupe ${
                  GROUP_TRANSLATION[UserGroup.ADMIN]
                }.`,
              ],
            },
          },
        },
        { status: 400 },
      )
    }

    throw error
  }

  return json<ActionData>({
    redirectTo: Routes.users.id(paramsResult.data.id).toString(),
  })
}

export function ErrorBoundary() {
  return <ErrorPage />
}

export default function Route() {
  const id = useRouteId()
  const { user } = useLoaderData<typeof loader>()
  const fetcher = useFetcher<typeof action>()
  useBackIfPossible({ fallbackRedirectTo: fetcher.data?.redirectTo })

  return (
    <PageLayout.Root>
      <PageLayout.Header.Root className="flex flex-col gap-2">
        <PageLayout.Header.BackLink to={Routes.users.id(id).toString()}>
          Fiche de {user.displayName}
        </PageLayout.Header.BackLink>

        <PageLayout.Header.Title>
          Modifier {user.displayName}
        </PageLayout.Header.Title>
      </PageLayout.Header.Root>

      <PageLayout.Content>
        <UserForm
          cancelFallbackTo={Routes.users.id(id).toString()}
          defaultUser={user}
          fetcher={fetcher}
        />
      </PageLayout.Content>
    </PageLayout.Root>
  )
}
