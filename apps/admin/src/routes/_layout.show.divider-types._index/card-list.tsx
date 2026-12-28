import { useLoaderData } from "@remix-run/react"

import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { SimpleEmpty } from "#i/core/data-display/empty.js"
import { Card } from "#i/core/layout/card.js"
import { Routes } from "#i/core/navigation.js"

import { DividerTypeItem } from "./item.js"
import type { loader } from "./loader.server.js"

export function CardList() {
  const { dividerTypes } = useLoaderData<typeof loader>()

  return (
    <Card>
      <Card.Header>
        <Card.Title>
          {dividerTypes.length}{" "}
          {dividerTypes.length > 1 ? "types de cloison" : "type de cloison"}
        </Card.Title>

        <Action asChild>
          <BaseLink to={Routes.show.dividerTypes.new.toString()}>
            <Action.Icon href="icon-plus-solid" />
            Créer
          </BaseLink>
        </Action>
      </Card.Header>

      <Card.Content hasListItems>
        {dividerTypes.length > 0 ? (
          <div className="grid grid-cols-[auto_1fr_auto] gap-x-2 md:gap-x-5">
            {dividerTypes.map((dividerType) => (
              <DividerTypeItem key={dividerType.id} dividerType={dividerType} />
            ))}
          </div>
        ) : (
          <SimpleEmpty
            titleElementType="h3"
            title="Aucun type de cloison"
            message="Les types de cloison s’afficheront ici."
            action={
              <Action asChild variant="secondary">
                <BaseLink to={Routes.show.dividerTypes.new.toString()}>
                  Créer un type de cloison
                </BaseLink>
              </Action>
            }
          />
        )}
      </Card.Content>
    </Card>
  )
}
