import type { MetaFunction } from "@remix-run/node"
import { useLoaderData } from "@remix-run/react"

import { ActivityFilters } from "#i/activity/filter-form.js"
import { SortAndFiltersFloatingAction } from "#i/core/controllers/sort-and-filters-floating-action.js"
import { Card } from "#i/core/layout/card.js"
import { PageLayout } from "#i/core/layout/page.js"
import { getPageTitle } from "#i/core/page-title.js"

import { CardList } from "./card-list.js"
import type { loader } from "./loader.server.js"

export { loader } from "./loader.server.js"

export const meta: MetaFunction = () => {
  return [{ title: getPageTitle("Activité") }]
}

export default function Route() {
  const { users, totalCount } = useLoaderData<typeof loader>()

  return (
    <PageLayout.Root>
      <PageLayout.Content className="flex flex-col gap-2 md:gap-5">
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
                <ActivityFilters users={users} />
              </Card.Content>
            </Card>
          </aside>
        </section>

        <SortAndFiltersFloatingAction totalCount={totalCount}>
          <ActivityFilters users={users} />
        </SortAndFiltersFloatingAction>
      </PageLayout.Content>
    </PageLayout.Root>
  )
}
