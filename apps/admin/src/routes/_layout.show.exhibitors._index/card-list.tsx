import { useOptimisticSearchParams } from "@animeaux/search-params-io"
import { useLoaderData } from "@remix-run/react"

import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { Paginator } from "#i/core/controllers/paginator.js"
import { SearchEmpty } from "#i/core/data-display/search-empty.js"
import { Card } from "#i/core/layout/card.js"
import { Routes } from "#i/core/navigation.js"
import { DownloadExhibitorsTrigger } from "#i/routes/downloads.show.exhibitors/trigger.js"
import { ExhibitorSearchParams } from "#i/show/exhibitors/search-params.js"

import type { loader } from "./loader.server.js"
import { Row, Rows } from "./rows.js"

export function CardList() {
  const { totalCount, pageCount, exhibitors, canExport } =
    useLoaderData<typeof loader>()
  const [searchParams] = useOptimisticSearchParams()

  return (
    <Card>
      <Card.Header>
        <Card.Title>
          {totalCount} {totalCount > 1 ? "exposants" : "exposant"}
        </Card.Title>

        {canExport ? (
          <DownloadExhibitorsTrigger asChild>
            <Action variant="text" color="gray">
              <Action.Icon href="icon-download-solid" />
              Exporter
            </Action>
          </DownloadExhibitorsTrigger>
        ) : null}
      </Card.Header>

      <Card.Content hasListItems>
        {exhibitors.length > 0 ? (
          <Rows>
            {exhibitors.map((exhibitor) => (
              <Row key={exhibitor.id} exhibitor={exhibitor} />
            ))}
          </Rows>
        ) : (
          <SearchEmpty
            isFiltered={!ExhibitorSearchParams.io.isEmpty(searchParams)}
            title="Aucun exposant trouvé"
            message="Les exposants s’afficheront ici."
            action={
              <Action asChild variant="secondary">
                <BaseLink to={Routes.show.applications.toString()}>
                  Voir les candidatures
                </BaseLink>
              </Action>
            }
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
