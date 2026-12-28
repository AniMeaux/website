import { UserGroup } from "@animeaux/prisma"
import { zu } from "@animeaux/zod-utils"
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/node"
import {
  json,
  unstable_composeUploadHandlers,
  unstable_createMemoryUploadHandler,
  unstable_parseMultipartFormData,
} from "@remix-run/node"
import { useFetcher, useLoaderData } from "@remix-run/react"

import {
  CloudinaryUploadApiError,
  createCloudinaryUploadHandler,
} from "#i/core/cloudinary.server.js"
import { ErrorPage, getErrorTitle } from "#i/core/data-display/error-page.js"
import { db } from "#i/core/db.server.js"
import { NotFoundError } from "#i/core/errors.server.js"
import { assertIsDefined } from "#i/core/is-defined.server.js"
import { PageLayout } from "#i/core/layout/page.js"
import { Routes, useBackIfPossible, useRouteId } from "#i/core/navigation.js"
import { getPageTitle } from "#i/core/page-title.js"
import { prisma } from "#i/core/prisma.server.js"
import { notFound } from "#i/core/response.server.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import { InvalidDateRangeError } from "#i/events/db.server.js"
import { ActionFormData, EventForm } from "#i/events/form.js"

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

  const event = await prisma.event.findUnique({
    where: { id: paramsResult.data.id },
    select: {
      description: true,
      endDate: true,
      image: true,
      isFullDay: true,
      isVisible: true,
      location: true,
      startDate: true,
      title: true,
      url: true,
    },
  })

  assertIsDefined(event)

  return json({ event })
}

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  const event = data?.event
  if (event == null) {
    return [{ title: getPageTitle(getErrorTitle(404)) }]
  }

  return [{ title: getPageTitle(`Modifier ${event.title}`) }]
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

  const cloudinaryUploadHandler = createCloudinaryUploadHandler({
    filter: ({ name }) => name === ActionFormData.keys.image,
  })

  try {
    const rawFormData = await unstable_parseMultipartFormData(
      request,
      unstable_composeUploadHandlers(
        cloudinaryUploadHandler,
        unstable_createMemoryUploadHandler({
          filter: ({ contentType }) => contentType == null,
        }),
      ),
    )

    const formData = ActionFormData.safeParse(rawFormData)
    if (!formData.success) {
      await cloudinaryUploadHandler.revert()
      return json<ActionData>(
        { errors: formData.error.flatten() },
        { status: 400 },
      )
    }

    await db.event.update(paramsResult.data.id, {
      description: formData.data.description,
      endDate: formData.data.endDate,
      image: formData.data.image,
      isFullDay: formData.data.isFullDay,
      isVisible: formData.data.isVisible,
      location: formData.data.location,
      startDate: formData.data.startDate,
      title: formData.data.title,
      url: formData.data.url || null,
    })
  } catch (error) {
    if (error instanceof Error) {
      await cloudinaryUploadHandler.revert()
    }

    if (error instanceof CloudinaryUploadApiError) {
      return json<ActionData>(
        {
          errors: {
            formErrors: [],
            fieldErrors: { image: [error.message] },
          },
        },
        { status: error.status },
      )
    }

    if (error instanceof NotFoundError) {
      return json<ActionData>(
        {
          errors: {
            formErrors: ["L’événement est introuvable."],
            fieldErrors: {},
          },
        },
        { status: 404 },
      )
    }

    if (error instanceof InvalidDateRangeError) {
      return json<ActionData>(
        {
          errors: {
            formErrors: [],
            fieldErrors: {
              endDate: [
                "Veuillez choisir une date de fin postérieure à la date de début.",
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
    redirectTo: Routes.events.id(paramsResult.data.id).toString(),
  })
}

export function ErrorBoundary() {
  return <ErrorPage />
}

export default function Route() {
  const id = useRouteId()
  const { event } = useLoaderData<typeof loader>()
  const fetcher = useFetcher<typeof action>()
  useBackIfPossible({ fallbackRedirectTo: fetcher.data?.redirectTo })

  return (
    <PageLayout.Root>
      <PageLayout.Header.Root className="flex flex-col gap-2">
        <PageLayout.Header.BackLink to={Routes.events.id(id).toString()}>
          {event.title}
        </PageLayout.Header.BackLink>

        <PageLayout.Header.Title>Modifier l’événement</PageLayout.Header.Title>
      </PageLayout.Header.Root>

      <PageLayout.Content>
        <EventForm
          submitLabel="Enregistrer"
          cancelFallbackTo={Routes.events.id(id).toString()}
          defaultEvent={event}
          fetcher={fetcher}
        />
      </PageLayout.Content>
    </PageLayout.Root>
  )
}
