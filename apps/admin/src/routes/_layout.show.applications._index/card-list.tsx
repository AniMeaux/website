import { useOptimisticSearchParams } from "@animeaux/search-params-io"
import { useLoaderData } from "@remix-run/react"

import { Action } from "#i/core/actions.js"
import { Paginator } from "#i/core/controllers/paginator.js"
import { SearchEmpty } from "#i/core/data-display/search-empty.js"
import { Card } from "#i/core/layout/card.js"
import { DownloadApplicationsTrigger } from "#i/routes/downloads.show.applications/trigger.js"
import { ApplicationSearchParams } from "#i/show/exhibitors/applications/search-params.js"

import { ApplicationItem } from "./item.js"
import type { loader } from "./route.js"

export function CardList() {
  const { totalCount, pageCount, applications, canExport } =
    useLoaderData<typeof loader>()
  const [searchParams] = useOptimisticSearchParams()

  return (
    <Card>
      <Card.Header>
        <Card.Title>
          {totalCount} {totalCount > 1 ? "candidatures" : "candidature"}
        </Card.Title>

        {canExport ? (
          <DownloadApplicationsTrigger asChild>
            <Action variant="text" color="gray">
              <Action.Icon href="icon-download-solid" />
              Exporter
            </Action>
          </DownloadApplicationsTrigger>
        ) : null}
      </Card.Header>

      <Card.Content hasListItems>
        {applications.length > 0 ? (
          <div className="grid grid-cols-[auto_1fr_auto] gap-x-2 md:gap-x-5 @lg/card-content:grid-cols-[auto_auto_1fr_auto] @3xl/card-content:grid-cols-[auto_auto_auto_1fr_auto_auto]">
            {applications.map((application) => (
              <ApplicationItem key={application.id} application={application} />
            ))}
          </div>
        ) : (
          <SearchEmpty
            isFiltered={!ApplicationSearchParams.isEmpty(searchParams)}
            title="Aucune candidature trouvée"
            message="Les candidatures reçues s’afficheront ici."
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
