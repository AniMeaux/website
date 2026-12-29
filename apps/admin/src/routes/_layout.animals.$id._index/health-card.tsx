import { ScreeningResult, Species } from "@animeaux/prisma"
import { useLoaderData } from "@remix-run/react"

import { getAnimalHealthTabPath } from "#i/animals/health/tab.js"
import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { ItemList } from "#i/core/data-display/item.js"
import { Card } from "#i/core/layout/card.js"

import {
  DiagnosisItem,
  HealthHelpers,
  NextVaccinationItem,
  ScreeningItems,
  SterilizationItem,
} from "./health-items.js"
import type { loader } from "./route.js"

/** Summary of the health, details are in the "Santé" tab. */
export function HealthCard() {
  const { canSeeHealthTab, animal } = useLoaderData<loader>()

  // Volunteers only see the screening results.
  const hasContent =
    canSeeHealthTab ||
    (animal.species === Species.CAT &&
      (animal.screeningFiv !== ScreeningResult.UNKNOWN ||
        animal.screeningFelv !== ScreeningResult.UNKNOWN))

  if (!hasContent) {
    return null
  }

  return (
    <Card>
      <Card.Header>
        <Card.Title>Santé</Card.Title>

        {canSeeHealthTab ? (
          <Action asChild variant="text">
            <BaseLink replace to={getAnimalHealthTabPath(animal.id)}>
              Voir tout
            </BaseLink>
          </Action>
        ) : null}
      </Card.Header>

      <Card.Content>
        <HealthHelpers />

        <ItemList>
          <SterilizationItem />
          <NextVaccinationItem />
          <ScreeningItems />
          <DiagnosisItem />
        </ItemList>
      </Card.Content>
    </Card>
  )
}
