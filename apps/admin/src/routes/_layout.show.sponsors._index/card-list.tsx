import { useOptimisticSearchParams } from "@animeaux/search-params-io"
import { useLoaderData } from "@remix-run/react"

import { Paginator } from "#i/core/controllers/paginator.js"
import { SearchEmpty } from "#i/core/data-display/search-empty.js"
import { Card } from "#i/core/layout/card.js"
import { SponsorSearchParams } from "#i/show/sponsors/search-params.js"

import { SponsorItem } from "./item.js"
import type { loader } from "./route.js"

export function CardList() {
  const { totalCount, pageCount, sponsors } = useLoaderData<typeof loader>()
  const [searchParams] = useOptimisticSearchParams()

  return (
    <Card>
      <Card.Header>
        <Card.Title>
          {totalCount} {totalCount > 1 ? "sponsors" : "sponsor"}
        </Card.Title>
      </Card.Header>

      <Card.Content hasListItems>
        {sponsors.length > 0 ? (
          <div className="grid grid-cols-[auto_1fr_auto] gap-x-2 md:gap-x-5 @lg/card-content:grid-cols-[auto_auto_1fr_auto]">
            {sponsors.map((sponsor) => (
              <SponsorItem key={sponsor.id} sponsor={sponsor} />
            ))}
          </div>
        ) : (
          <SearchEmpty
            isFiltered={!SponsorSearchParams.isEmpty(searchParams)}
            title="Aucun sponsor trouvé"
            message="Les sponsors s’afficheront ici."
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
