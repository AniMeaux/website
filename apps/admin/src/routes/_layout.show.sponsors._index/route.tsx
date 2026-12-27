import { UserGroup } from "@animeaux/prisma"
import type { LoaderFunctionArgs } from "@remix-run/node"
import { json } from "@remix-run/node"
import type { MetaFunction } from "@remix-run/react"
import { useLoaderData } from "@remix-run/react"
import invariant from "tiny-invariant"

import { SortAndFiltersFloatingAction } from "#i/core/controllers/sort-and-filters-floating-action.js"
import { db } from "#i/core/db.server.js"
import { Card } from "#i/core/layout/card.js"
import { PageLayout } from "#i/core/layout/page.js"
import { getPageTitle } from "#i/core/page-title.js"
import { notFound } from "#i/core/response.server.js"
import { PageSearchParams } from "#i/core/search-params.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import { SponsorFilters } from "#i/show/sponsors/filter-form.js"
import { SponsorSearchParams } from "#i/show/sponsors/search-params.js"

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

  const { sponsors, totalCount } = await db.show.sponsor.findMany({
    page: PageSearchParams.parse(searchParams).page,
    countPerPage: SPONSOR_COUNT_PER_PAGE,
    searchParams: SponsorSearchParams.parse(searchParams),
    select: {
      id: true,
      isVisible: true,

      category: true,
      logoPath: true,
      name: true,
      url: true,

      exhibitor: {
        select: {
          id: true,
          logoPath: true,
          name: true,
          links: true,
        },
      },
    },
  })

  const pageCount = Math.ceil(totalCount / SPONSOR_COUNT_PER_PAGE)

  return json({
    totalCount,
    pageCount,
    sponsors: sponsors.map(({ exhibitor, logoPath, name, url, ...sponsor }) => {
      if (exhibitor == null) {
        invariant(logoPath != null, "A logoPath should be defined")
        invariant(name != null, "A name should be defined")
        invariant(url != null, "A url should be defined")

        return {
          ...sponsor,
          logoPath,
          name,
          url,

          // Add this for a better type completion.
          exhibitorId: null,
        }
      }

      const exhibitorUrl = exhibitor.links[0]

      if (exhibitorUrl == null) {
        throw notFound()
      }

      return {
        ...sponsor,
        exhibitorId: exhibitor.id,
        logoPath: exhibitor.logoPath,
        name: exhibitor.name,
        url: exhibitorUrl,
      }
    }),
  })
}

const SPONSOR_COUNT_PER_PAGE = 20

export const meta: MetaFunction = () => {
  return [{ title: getPageTitle("Sponsors") }]
}

export default function Route() {
  const { totalCount } = useLoaderData<typeof loader>()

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
              <SponsorFilters />
            </Card.Content>
          </Card>
        </aside>
      </section>

      <SortAndFiltersFloatingAction totalCount={totalCount}>
        <SponsorFilters />
      </SortAndFiltersFloatingAction>
    </PageLayout.Content>
  )
}
