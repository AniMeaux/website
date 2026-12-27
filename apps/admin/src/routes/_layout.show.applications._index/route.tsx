import { UserGroup } from "@animeaux/prisma"
import type { LoaderFunctionArgs } from "@remix-run/node"
import { json } from "@remix-run/node"
import type { MetaFunction } from "@remix-run/react"
import { useLoaderData } from "@remix-run/react"
import { promiseHash } from "remix-utils/promise"

import { SortAndFiltersFloatingAction } from "#i/core/controllers/sort-and-filters-floating-action.js"
import { db } from "#i/core/db.server.js"
import { Card } from "#i/core/layout/card.js"
import { PageLayout } from "#i/core/layout/page.js"
import { getPageTitle } from "#i/core/page-title.js"
import { PageSearchParams } from "#i/core/search-params.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import { ApplicationFilters } from "#i/show/exhibitors/applications/filter-form.js"
import { ApplicationSearchParams } from "#i/show/exhibitors/applications/search-params.js"
import { hasGroups } from "#i/users/groups.js"

import { CardList } from "./card-list.js"

export async function loader({ request }: LoaderFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.SHOW_ORGANIZER,
  ])

  const searchParams = new URL(request.url).searchParams

  const {
    applications: { applications, totalCount },
    standSizes,
  } = await promiseHash({
    applications: db.show.exhibitor.application.findMany({
      pagination: {
        page: PageSearchParams.parse(searchParams).page,
        countPerPage: APPLICATION_COUNT_PER_PAGE,
      },
      searchParams: ApplicationSearchParams.parse(searchParams),
      select: {
        createdAt: true,
        id: true,
        status: true,
        structureActivityFields: true,
        structureActivityTargets: true,
        structureLegalStatus: true,
        structureLegalStatusOther: true,
        structureName: true,
      },
    }),

    standSizes: db.show.standSize.findMany({
      select: { id: true, label: true },
    }),
  })

  const pageCount = Math.ceil(totalCount / APPLICATION_COUNT_PER_PAGE)

  const canExport = hasGroups(currentUser, [UserGroup.ADMIN])

  return json({
    totalCount,
    pageCount,
    applications,
    standSizes,
    canExport,
  })
}

const APPLICATION_COUNT_PER_PAGE = 20

export const meta: MetaFunction = () => {
  return [{ title: getPageTitle("Candidatures") }]
}

export default function Route() {
  const { totalCount, standSizes } = useLoaderData<typeof loader>()

  return (
    <PageLayout.Content className="grid grid-cols-1">
      <section className="flex flex-col gap-2 md:flex-row md:gap-5">
        <section className="flex flex-col md:min-w-0 md:flex-2 md:shrink-2">
          <CardList />
        </section>

        <aside className="hidden max-w-75 min-w-62.5 flex-1 flex-col md:flex">
          <Card className="sticky top-[calc(20px+var(--header-height))] max-h-[calc(100vh-40px-var(--header-height))]">
            <Card.Header>
              <Card.Title>Filtrer</Card.Title>
            </Card.Header>

            <Card.Content hasVerticalScroll>
              <ApplicationFilters standSizes={standSizes} />
            </Card.Content>
          </Card>
        </aside>
      </section>

      <SortAndFiltersFloatingAction totalCount={totalCount}>
        <ApplicationFilters standSizes={standSizes} />
      </SortAndFiltersFloatingAction>
    </PageLayout.Content>
  )
}
