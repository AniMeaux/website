import { UserGroup } from "@animeaux/prisma"
import type { zu } from "@animeaux/zod-utils"
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/node"
import { json, redirect } from "@remix-run/node"
import { useFetcher } from "@remix-run/react"

import { ErrorPage } from "#i/core/data-display/error-page.js"
import { db } from "#i/core/db.server.js"
import { EmailAlreadyUsedError } from "#i/core/errors.server.js"
import { Card } from "#i/core/layout/card.js"
import { PageLayout } from "#i/core/layout/page.js"
import { Routes } from "#i/core/navigation.js"
import { getPageTitle } from "#i/core/page-title.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import { MissingPasswordError } from "#i/users/db.server.js"
import { ActionFormData, UserForm } from "#i/users/form.js"

export async function loader({ request }: LoaderFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [UserGroup.ADMIN])

  return new Response("Ok")
}

export const meta: MetaFunction = () => {
  return [{ title: getPageTitle("Nouvel utilisateur") }]
}

type ActionData = {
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
    const userId = await db.user.create({
      displayName: formData.data.displayName,
      email: formData.data.email,
      groups: formData.data.groups,
      temporaryPassword: formData.data.temporaryPassword,
    })

    throw redirect(Routes.users.id(userId).toString())
  } catch (error) {
    if (error instanceof MissingPasswordError) {
      return json<ActionData>(
        {
          errors: {
            formErrors: [],
            fieldErrors: {
              temporaryPassword: ["Veuillez entrer un mot de passe"],
            },
          },
        },
        { status: 400 },
      )
    }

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

    throw error
  }
}

export function ErrorBoundary() {
  return <ErrorPage />
}

export default function Route() {
  const fetcher = useFetcher<typeof action>()

  return (
    <PageLayout.Root>
      <PageLayout.Content className="flex flex-col items-center">
        <Card className="w-full md:max-w-150">
          <Card.Header>
            <Card.Title>Nouvel utilisateur</Card.Title>
          </Card.Header>

          <Card.Content>
            <UserForm
              cancelFallbackTo={Routes.users.toString()}
              fetcher={fetcher}
            />
          </Card.Content>
        </Card>
      </PageLayout.Content>
    </PageLayout.Root>
  )
}
