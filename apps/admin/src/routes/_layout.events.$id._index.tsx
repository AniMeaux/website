import { UserGroup } from "@animeaux/prisma"
import { zu } from "@animeaux/zod-utils"
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/node"
import { json, redirect } from "@remix-run/node"
import { useFetcher, useLoaderData } from "@remix-run/react"
import { DateTime } from "luxon"

import { Action, ProseInlineAction } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { ErrorPage, getErrorTitle } from "#i/core/data-display/error-page.js"
import { DynamicImage } from "#i/core/data-display/image.js"
import { db } from "#i/core/db.server.js"
import { NotFoundError } from "#i/core/errors.server.js"
import { assertIsDefined } from "#i/core/is-defined.server.js"
import { Card } from "#i/core/layout/card.js"
import { PageLayout } from "#i/core/layout/page.js"
import { Routes } from "#i/core/navigation.js"
import { getPageTitle } from "#i/core/page-title.js"
import { Dialog } from "#i/core/popovers/dialog.js"
import { MoreMenu } from "#i/core/popovers/more-menu.js"
import { prisma } from "#i/core/prisma.server.js"
import { notFound } from "#i/core/response.server.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import { formatEventDates } from "#i/events/dates.js"
import { ActionFormData } from "#i/events/form.js"
import {
  EventMonthSearchParams,
  NewEventSearchParams,
} from "#i/events/search-params.js"
import { Icon } from "#i/generated/icon.js"
import { DownloadPictureLink } from "#i/routes/downloads.picture.$id/link.js"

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
      id: true,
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

  return [{ title: getPageTitle(event.title) }]
}

export async function action({ request, params }: ActionFunctionArgs) {
  if (request.method.toUpperCase() !== "DELETE") {
    throw notFound()
  }

  const currentUser = await db.currentUser.get(request, {
    select: { groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [UserGroup.ADMIN])

  const paramsResult = ParamsSchema.safeParse(params)
  if (!paramsResult.success) {
    throw notFound()
  }

  try {
    await db.event.delete(paramsResult.data.id)
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw notFound()
    }

    throw error
  }

  // We are forced to redirect to avoid re-calling the loader with a
  // non-existing event.
  throw redirect(Routes.events.toString())
}

export function ErrorBoundary() {
  return <ErrorPage />
}

export default function Route() {
  return (
    <PageLayout.Root>
      <Header />

      <PageLayout.Content className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0px,2fr)_minmax(250px,1fr)] md:items-start md:gap-5">
        <TitleCard />
        <DetailsCard />
        <ImageCard />
      </PageLayout.Content>
    </PageLayout.Root>
  )
}

function Header() {
  const { event } = useLoaderData<typeof loader>()

  return (
    <PageLayout.Header.Root className="flex flex-col">
      <PageLayout.Header.BackLink
        to={{
          pathname: Routes.events.toString(),
          search: EventMonthSearchParams.format({
            month: DateTime.fromISO(event.startDate),
          }),
        }}
      >
        Événements
      </PageLayout.Header.BackLink>
    </PageLayout.Header.Root>
  )
}

function TitleCard() {
  const { event } = useLoaderData<typeof loader>()

  return (
    <Card className="md:col-span-full">
      <Card.Content className="md:flex-row md:items-center">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h1 className="text-title-hero-small md:text-title-hero-large">
            {event.title}
          </h1>

          <p className="flex items-center gap-2 text-caption-default">
            {event.isVisible ? (
              <>
                <Icon
                  href="icon-globe-solid"
                  className="icon-3.5 text-texte-succes"
                />
                Visible sur le site
              </>
            ) : (
              <>
                <Icon
                  href="icon-eye-slash-solid"
                  className="icon-3.5 text-texte-alerte"
                />
                Brouillon, pas visible sur le site
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Action asChild variant="secondary">
            <BaseLink to={Routes.events.id(event.id).edit.toString()}>
              <Action.Icon href="icon-pen-solid" />
              Modifier
            </BaseLink>
          </Action>

          <MoreMenu>
            {event.isVisible ? (
              <MoreMenu.LinkItem
                // Events don't have their own page on the website.
                to={`${CLIENT_ENV.WEBSITE_URL}${
                  DateTime.fromISO(event.endDate) < DateTime.now()
                    ? "/evenements/passes"
                    : "/evenements"
                }`}
                shouldOpenInNewTarget
                icon="icon-arrow-up-right-from-square-solid"
              >
                Voir sur le site
              </MoreMenu.LinkItem>
            ) : null}

            <MoreMenu.LinkItem
              to={{
                pathname: Routes.events.new.toString(),
                search: NewEventSearchParams.format({
                  duplicatedEventId: event.id,
                }),
              }}
              icon="icon-copy-solid"
            >
              Dupliquer
            </MoreMenu.LinkItem>

            <MoreMenu.Separator />

            <DeleteMenuItem />
          </MoreMenu>
        </div>
      </Card.Content>
    </Card>
  )
}

function DetailsCard() {
  const { event } = useLoaderData<typeof loader>()

  return (
    <Card>
      <Card.Header>
        <Card.Title>Détails</Card.Title>

        <Action asChild variant="text">
          <BaseLink to={Routes.events.id(event.id).edit.toString()}>
            Modifier
          </BaseLink>
        </Action>
      </Card.Header>

      <Card.Content>
        <dl className="flex flex-col">
          <DetailsRow label="Quand">{formatEventDates(event)}</DetailsRow>
          <DetailsRow label="Où">{event.location}</DetailsRow>

          {event.url != null ? (
            <DetailsRow label="Lien externe">
              <ProseInlineAction asChild>
                <BaseLink shouldOpenInNewTarget to={event.url}>
                  {event.url}
                </BaseLink>
              </ProseInlineAction>
            </DetailsRow>
          ) : null}
        </dl>

        <p className="wrap-anywhere whitespace-pre-line">{event.description}</p>
      </Card.Content>
    </Card>
  )
}

function DetailsRow({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex justify-between gap-4 border-b border-bordure-ligne py-2 first:pt-0 last:border-b-0">
      <dt className="flex-none text-texte-secondaire">{label}</dt>
      <dd className="min-w-0 text-right text-body-emphasis wrap-anywhere">
        {children}
      </dd>
    </div>
  )
}

function ImageCard() {
  const { event } = useLoaderData<typeof loader>()

  return (
    <Card>
      <Card.Header>
        <Card.Title>Affiche</Card.Title>

        <DownloadPictureLink
          asChild
          pictureId={event.image}
          fileName={`${event.title} (affiche)`}
        >
          <Action variant="text">Télécharger</Action>
        </DownloadPictureLink>

        <Action asChild variant="text">
          <BaseLink to={Routes.events.id(event.id).edit.toString()}>
            Modifier
          </BaseLink>
        </Action>
      </Card.Header>

      <Card.Content>
        <DynamicImage
          imageId={event.image}
          alt={event.title}
          fallbackSize="512"
          sizeMapping={{ default: "100vw", md: "30vw" }}
          className="w-full rounded-3"
        />
      </Card.Content>
    </Card>
  )
}

function DeleteMenuItem() {
  const { event } = useLoaderData<typeof loader>()
  const fetcher = useFetcher<typeof action>()

  return (
    <MoreMenu.DeleteItem>
      <Dialog.Content variant="alert">
        <Dialog.Header>Supprimer cet événement ?</Dialog.Header>

        <Dialog.Message>
          « <strong className="text-body-emphasis">{event.title}</strong> »
          disparaîtra de l’application
          {event.isVisible ? " et du site" : null}, c’est définitif.
        </Dialog.Message>

        {event.isVisible ? (
          <Dialog.Alternative
            action={
              <Action asChild variant="secondary">
                <BaseLink
                  to={{
                    pathname: Routes.events.id(event.id).edit.toString(),
                    hash: ActionFormData.keys.isVisible,
                  }}
                >
                  Le modifier
                </BaseLink>
              </Action>
            }
          >
            <strong className="text-body-emphasis">
              Pour le cacher seulement ?
            </strong>
            <br />
            Mieux vaut le passer en brouillon.
          </Dialog.Alternative>
        ) : null}

        <Dialog.Actions>
          <Dialog.CloseAction>Annuler</Dialog.CloseAction>

          <fetcher.Form method="DELETE" className="flex">
            <Dialog.ConfirmAction type="submit">
              Oui, supprimer
            </Dialog.ConfirmAction>
          </fetcher.Form>
        </Dialog.Actions>
      </Dialog.Content>
    </MoreMenu.DeleteItem>
  )
}
