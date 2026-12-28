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
import { useFetcher, useLoaderData } from "@remix-run/react"

import {
  CloudinaryUploadApiError,
  createCloudinaryUploadHandler,
} from "#i/core/cloudinary.server.js"
import { ErrorPage } from "#i/core/data-display/error-page.js"
import { db } from "#i/core/db.server.js"
import { assertIsDefined } from "#i/core/is-defined.server.js"
import { PageLayout } from "#i/core/layout/page.js"
import { Routes } from "#i/core/navigation.js"
import { getPageTitle } from "#i/core/page-title.js"
import { prisma } from "#i/core/prisma.server.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import { InvalidDateRangeError } from "#i/events/db.server.js"
import { ActionFormData, EventForm } from "#i/events/form.js"
import { NewEventSearchParams } from "#i/events/search-params.js"

type LoaderData = Pick<
  React.ComponentPropsWithoutRef<typeof EventForm>,
  "defaultEvent"
>

export async function loader({ request }: LoaderFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [UserGroup.ADMIN])

  const { date, duplicatedEventId } = NewEventSearchParams.parse(
    new URL(request.url).searchParams,
  )

  if (duplicatedEventId != null) {
    const duplicatedEvent = await prisma.event.findUnique({
      where: { id: duplicatedEventId },
      // Dates must be chosen again, and the copy starts as a draft.
      select: { description: true, image: true, location: true, title: true },
    })

    assertIsDefined(duplicatedEvent)

    return json<LoaderData>({ defaultEvent: duplicatedEvent })
  }

  if (date != null) {
    return json<LoaderData>({
      defaultEvent: { startDate: date.toISO(), endDate: date.toISO() },
    })
  }

  return json<LoaderData>({})
}

export const meta: MetaFunction = () => {
  return [{ title: getPageTitle("Nouvel événement") }]
}

type ActionData = {
  errors?: zu.inferFlattenedErrors<typeof ActionFormData.schema>
}

export async function action({ request }: ActionFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [UserGroup.ADMIN])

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

    const eventId = await db.event.create({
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

    throw redirect(Routes.events.id(eventId).toString())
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
}

export function ErrorBoundary() {
  return <ErrorPage />
}

export default function Route() {
  const { defaultEvent } = useLoaderData<typeof loader>()
  const fetcher = useFetcher<typeof action>()

  return (
    <PageLayout.Root>
      <PageLayout.Header.Root className="flex flex-col gap-2">
        <PageLayout.Header.BackLink to={Routes.events.toString()}>
          Événements
        </PageLayout.Header.BackLink>

        <PageLayout.Header.Title>Nouvel événement</PageLayout.Header.Title>
      </PageLayout.Header.Root>

      <PageLayout.Content>
        <EventForm
          submitLabel="Créer"
          cancelFallbackTo={Routes.events.toString()}
          defaultEvent={defaultEvent}
          fetcher={fetcher}
        />
      </PageLayout.Content>
    </PageLayout.Root>
  )
}
