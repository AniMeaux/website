import { UserGroup } from "@animeaux/prisma"
import type { zu } from "@animeaux/zod-utils"
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/node"
import {
  json,
  redirect,
  unstable_composeUploadHandlers,
  unstable_createMemoryUploadHandler,
  unstable_parseMultipartFormData,
} from "@remix-run/node"
import { useFetcher } from "@remix-run/react"
import invariant from "tiny-invariant"

import { AnimalCreationSteps } from "#i/animals/creation-steps.js"
import { ActionFormData, AnimalPicturesForm } from "#i/animals/pictures/form.js"
import {
  CloudinaryUploadApiError,
  createCloudinaryUploadHandler,
} from "#i/core/cloudinary.server.js"
import { ErrorPage } from "#i/core/data-display/error-page.js"
import { db } from "#i/core/db.server.js"
import { Form } from "#i/core/form-elements/form.js"
import { Card } from "#i/core/layout/card.js"
import { PageLayout } from "#i/core/layout/page.js"
import { Routes } from "#i/core/navigation.js"
import { getPageTitle } from "#i/core/page-title.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"

export async function loader({ request }: LoaderFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { groups: true, draft: true },
  })

  assertCurrentUserHasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
  ])

  await db.animal.profile.assertDraftIsValid(currentUser.draft)
  await db.animal.situation.assertDraftIsValid(currentUser.draft)

  return new Response("Ok")
}

export const meta: MetaFunction = () => {
  return [{ title: getPageTitle(["Nouvel animal", "Photos"]) }]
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
  await db.animal.situation.assertDraftIsValid(currentUser.draft)

  try {
    const rawFormData = await unstable_parseMultipartFormData(
      request,
      unstable_composeUploadHandlers(
        createCloudinaryUploadHandler({
          filter: ({ name }) => name === ActionFormData.keys.pictures,
        }),
        unstable_createMemoryUploadHandler({
          filter: ({ contentType }) => contentType == null,
        }),
      ),
    )

    const formData = ActionFormData.safeParse(rawFormData)
    if (!formData.success) {
      return json<ActionData>(
        { errors: formData.error.flatten() },
        { status: 400 },
      )
    }

    const avatar = formData.data.pictures[0]
    invariant(avatar != null, "The avatar should exists")

    const animalId = await db.animal.create(
      currentUser.draft,
      {
        avatar,
        pictures: formData.data.pictures.slice(1),
      },
      currentUser,
    )

    // Redirect instead of going back so we can display the newly created
    // animal.
    throw redirect(Routes.animals.id(animalId).toString())
  } catch (error) {
    if (error instanceof CloudinaryUploadApiError) {
      return json<ActionData>(
        {
          errors: {
            formErrors: [error.message],
            fieldErrors: {},
          },
        },
        { status: error.status },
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
          <Card.Header isVertical>
            <Card.Title>Nouvel animal</Card.Title>
            <AnimalCreationSteps activeStep="pictures" />
          </Card.Header>

          <Card.Content>
            <AnimalPicturesForm
              leaveAction={
                <Form.PreviousStepAction
                  to={Routes.animals.new.situation.toString()}
                />
              }
              fetcher={fetcher}
            />
          </Card.Content>
        </Card>
      </PageLayout.Content>
    </PageLayout.Root>
  )
}
