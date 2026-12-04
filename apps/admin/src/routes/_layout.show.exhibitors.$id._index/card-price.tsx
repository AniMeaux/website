import { useLoaderData } from "@remix-run/react"

import { Card } from "#i/core/layout/card.js"
import { ParticipationReceipt } from "#i/show/exhibitors/participation-receipt.js"

import type { loader } from "./loader.server.js"

export function CardPrice() {
  const { exhibitor } = useLoaderData<typeof loader>()

  return (
    <Card>
      <Card.Header>
        <Card.Title>Prix de la prestation</Card.Title>
      </Card.Header>

      <Card.Content>
        <ParticipationReceipt
          standSize={exhibitor.size}
          exhibitorCategory={exhibitor.category}
          hasCorner={exhibitor.hasCorner}
          hasElectricalConnection={exhibitor.hasElectricalConnection}
          tableCount={exhibitor.tableCount}
          hasTableCloths={exhibitor.hasTableCloths}
          breakfastPeopleCountSaturday={exhibitor.breakfastPeopleCountSaturday}
          breakfastPeopleCountSunday={exhibitor.breakfastPeopleCountSunday}
          peopleCount={exhibitor.peopleCount}
          dividerCount={exhibitor.dividerCount}
        />
      </Card.Content>
    </Card>
  )
}
