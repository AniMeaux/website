import { useLoaderData } from "@remix-run/react"

import { AnimalItem } from "#i/animals/item.js"
import { AnimalSearchParams } from "#i/animals/search-params.js"
import { ACTIVE_ANIMAL_STATUS } from "#i/animals/status.js"
import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { SimpleEmpty } from "#i/core/data-display/empty.js"
import { Card } from "#i/core/layout/card.js"
import { Routes } from "#i/core/navigation.js"

import type { loader } from "./loader.server.js"

export function CardManagedAnimals() {
  const { currentUser, animal } = useLoaderData<typeof loader>()

  if (animal == null || !animal.isCurrentUserManager) {
    return null
  }

  return (
    <Card>
      <Card.Header>
        <Card.Title>
          {animal.managedCount === 0
            ? "À votre charge"
            : animal.managedCount > 1
              ? `${animal.managedCount} animaux à votre charge`
              : "1 animal à votre charge"}
        </Card.Title>

        {animal.managedCount > 0 ? (
          <Action asChild variant="text">
            <BaseLink
              to={{
                pathname: Routes.animals.toString(),
                search: AnimalSearchParams.format({
                  statuses: new Set(ACTIVE_ANIMAL_STATUS),
                  managersId: new Set([currentUser.id]),
                }),
              }}
            >
              Tout voir
            </BaseLink>
          </Action>
        ) : null}
      </Card.Header>

      <Card.Content hasHorizontalScroll={animal.managedCount > 0}>
        {animal.managedCount === 0 || animal.managed == null ? (
          <SimpleEmpty
            isCompact
            titleElementType="h3"
            title="Aucun animal à votre charge"
            message="Les animaux que vous gérez s’afficheront ici."
            action={
              <Action asChild variant="secondary">
                <BaseLink to={Routes.animals.toString()}>
                  Voir les animaux
                </BaseLink>
              </Action>
            }
          />
        ) : (
          <ul className="flex">
            {animal.managed.map((animal) => (
              <li
                key={animal.id}
                className="flex flex-none flex-col first:pl-3 last:pr-3 md:first:pl-3 md:last:pr-3"
              >
                <AnimalItem
                  animal={animal}
                  imageSizeMapping={{ default: "150px" }}
                  className="w-40 md:w-42.5"
                />
              </li>
            ))}
          </ul>
        )}
      </Card.Content>
    </Card>
  )
}
