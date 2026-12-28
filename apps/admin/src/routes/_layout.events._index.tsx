import { UserGroup } from "@animeaux/prisma"
import type { LoaderFunctionArgs, MetaFunction } from "@remix-run/node"
import { json } from "@remix-run/node"
import { useLoaderData } from "@remix-run/react"
import { DateTime } from "luxon"

import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { db } from "#i/core/db.server.js"
import { Card } from "#i/core/layout/card.js"
import { PageLayout } from "#i/core/layout/page.js"
import { Routes } from "#i/core/navigation.js"
import { getPageTitle } from "#i/core/page-title.js"
import { prisma } from "#i/core/prisma.server.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import { EventCalendar } from "#i/events/calendar.js"
import { EventMonthSearchParams } from "#i/events/search-params.js"
import type { IconName } from "#i/generated/icon.js"

export async function loader({ request }: LoaderFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [UserGroup.ADMIN])

  const searchParams = new URL(request.url).searchParams
  const month = (
    EventMonthSearchParams.parse(searchParams).month ?? DateTime.now()
  ).startOf("month")

  const events = await prisma.event.findMany({
    // Include events that started before the month or end after it.
    where: {
      startDate: { lt: month.plus({ months: 1 }).toJSDate() },
      OR: [
        { endDate: { gt: month.toJSDate() } },
        { startDate: { gte: month.toJSDate() } },
      ],
    },
    orderBy: [
      { startDate: "asc" },
      // If two events start at the same time, display the one that ends the
      // earliest first.
      { endDate: "asc" },
    ],
    select: {
      endDate: true,
      id: true,
      isFullDay: true,
      isVisible: true,
      startDate: true,
      title: true,
    },
  })

  return json({ events, month: month.toISODate() })
}

export const meta: MetaFunction = () => {
  return [{ title: getPageTitle("Événements") }]
}

export default function Route() {
  const { events, month: isoMonth } = useLoaderData<typeof loader>()
  const month = DateTime.fromISO(isoMonth)

  return (
    <PageLayout.Root>
      <PageLayout.Header.Root className="grid grid-cols-fr-auto items-center gap-2">
        <PageLayout.Header.Title>Événements</PageLayout.Header.Title>

        <Action asChild>
          <BaseLink to={Routes.events.new.toString()}>
            <Action.Icon href="icon-plus-solid" />
            Créer
          </BaseLink>
        </Action>
      </PageLayout.Header.Root>

      <PageLayout.Content className="flex flex-col">
        <Card>
          <Card.Content className="gap-3 md:gap-3">
            <div className="grid grid-cols-[auto_minmax(0px,1fr)_auto] items-center gap-2">
              <MonthAction
                month={month.minus({ months: 1 })}
                label="Mois précédent"
                icon="icon-angle-left-solid"
              />

              <h2
                aria-live="polite"
                className="text-center text-title-section first-letter:uppercase"
              >
                {month.toFormat("LLLL yyyy")}
              </h2>

              <MonthAction
                month={month.plus({ months: 1 })}
                label="Mois suivant"
                icon="icon-angle-right-solid"
              />
            </div>

            <p className="text-caption-default text-texte-secondaire">
              Touchez un jour pour ajouter un événement.
            </p>

            <EventCalendar events={events} month={month} />
          </Card.Content>
        </Card>
      </PageLayout.Content>
    </PageLayout.Root>
  )
}

function MonthAction({
  month,
  label,
  icon,
}: {
  month: DateTime
  label: string
  icon: IconName
}) {
  return (
    <Action asChild isIconOnly variant="soft">
      <BaseLink
        // Leave the calendar with a single "back", whatever the month.
        replace
        to={{ search: EventMonthSearchParams.format({ month }) }}
        title={label}
      >
        <Action.Icon href={icon} />
        <span className="sr-only">{label}</span>
      </BaseLink>
    </Action>
  )
}
