import { useOptimisticSearchParams } from "@animeaux/search-params-io"
import { useLoaderData } from "@remix-run/react"

import { ActivitySearchParams } from "#i/activity/search-params.js"
import { Paginator } from "#i/core/controllers/paginator.js"
import { SearchEmpty } from "#i/core/data-display/search-empty.js"
import { Card } from "#i/core/layout/card.js"

import { ActivityItem } from "./item.js"
import type { loader } from "./loader.server.js"

export function CardList() {
  const { totalCount, pageCount, activities } = useLoaderData<typeof loader>()

  const [searchParams] = useOptimisticSearchParams()

  return (
    <Card>
      <Card.Header>
        <Card.Title>
          {totalCount} {totalCount > 1 ? "activités" : "activité"}
        </Card.Title>
      </Card.Header>

      <Card.Content hasListItems>
        {activities.length > 0 ? (
          <div className="grid grid-cols-[auto_auto_auto_minmax(max-content,1fr)] gap-x-2 md:gap-x-5">
            {activities.map((activity) => (
              <ActivityItem key={activity.id} activity={activity} />
            ))}
          </div>
        ) : (
          <SearchEmpty
            isFiltered={!ActivitySearchParams.io.isEmpty(searchParams)}
            title="Aucune activité trouvée"
            message="Les changements faits dans l’app s’afficheront ici."
          />
        )}
      </Card.Content>

      {pageCount > 1 ? (
        <Card.Footer>
          <Paginator pageCount={pageCount} />
        </Card.Footer>
      ) : null}
    </Card>
  )
}
