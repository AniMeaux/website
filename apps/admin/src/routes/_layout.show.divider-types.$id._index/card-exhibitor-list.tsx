import { useLoaderData } from "@remix-run/react"

import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { SimpleEmpty } from "#i/core/data-display/empty.js"
import { Card } from "#i/core/layout/card.js"
import { Routes } from "#i/core/navigation.js"
import { ExhibitorSearchParams } from "#i/show/exhibitors/search-params.js"

import { ExhibitorItem } from "./exhibitor-item.js"
import type { loader } from "./loader.server.js"

export function CardExhibitorList() {
  const { dividerType, exhibitors, exhibitorTotalCount } =
    useLoaderData<typeof loader>()

  return (
    <Card>
      <Card.Header>
        <Card.Title>
          {exhibitorTotalCount}{" "}
          {exhibitorTotalCount > 1 ? "exposants" : "exposant"}
        </Card.Title>

        {exhibitorTotalCount > 0 ? (
          <Action asChild variant="text">
            <BaseLink
              to={{
                pathname: Routes.show.exhibitors.toString(),
                search: ExhibitorSearchParams.io.format({
                  sort: ExhibitorSearchParams.Sort.Enum.DIVIDER_COUNT,
                  dividerTypesId: new Set([dividerType.id]),
                }),
              }}
            >
              Tout voir
            </BaseLink>
          </Action>
        ) : null}
      </Card.Header>

      <Card.Content hasListItems>
        {exhibitors.length > 0 ? (
          <div className="grid grid-cols-[auto_1fr_auto] gap-x-2 md:gap-x-5 @md:grid-cols-[auto_auto_1fr_auto]">
            {exhibitors.map((exhibitor) => (
              <ExhibitorItem key={exhibitor.id} exhibitor={exhibitor} />
            ))}
          </div>
        ) : (
          <SimpleEmpty
            isCompact
            titleElementType="h3"
            title="Aucun exposant"
            message="Les exposants avec ce type de cloison s’afficheront ici."
            action={
              <Action asChild variant="secondary">
                <BaseLink to={Routes.show.exhibitors.toString()}>
                  Voir les exposants
                </BaseLink>
              </Action>
            }
          />
        )}
      </Card.Content>
    </Card>
  )
}
