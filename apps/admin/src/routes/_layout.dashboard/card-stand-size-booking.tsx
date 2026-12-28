import type { SerializeFrom } from "@remix-run/node"
import { useLoaderData } from "@remix-run/react"

import { BaseLink } from "#i/core/base-link.js"
import { SimpleEmpty } from "#i/core/data-display/empty.js"
import { Card } from "#i/core/layout/card.js"
import { Routes } from "#i/core/navigation.js"
import { StandSizeBookingChip } from "#i/show/stand-size/booking-chip.js"
import { StandSizeBookingIcon } from "#i/show/stand-size/booking-icon.js"

import type { loader } from "./loader.server.js"

export function CardStandSizeBooking() {
  const { show } = useLoaderData<typeof loader>()

  if (show == null) {
    return null
  }

  return (
    <Card>
      <Card.Header>
        <Card.Title>Remplissage des stands</Card.Title>
      </Card.Header>

      <Card.Content hasListItems>
        {show.standSizes.length === 0 ? (
          <SimpleEmpty
            isCompact
            isPollenHidden
            titleElementType="h3"
            title="Aucune taille de stand"
            message="Le remplissage des stands s’affichera ici."
          />
        ) : (
          <div className="grid grid-cols-[auto_1fr_auto] gap-x-2 md:gap-x-5">
            {show.standSizes.map((standSize) => (
              <StandSizeItem key={standSize.id} standSize={standSize} />
            ))}
          </div>
        )}
      </Card.Content>
    </Card>
  )
}

function StandSizeItem({
  standSize,
}: {
  standSize: NonNullable<
    SerializeFrom<typeof loader>["show"]
  >["standSizes"][number]
}) {
  return (
    <BaseLink
      to={Routes.show.standSizes.id(standSize.id).toString()}
      className="col-span-full grid min-h-10 grid-cols-subgrid items-center border-t border-bordure-ligne px-1 py-2 first:border-t-0 hover:bg-charte-creme focus-visible:z-10 focus-visible:focus-ring md:px-3"
    >
      <StandSizeBookingIcon standSize={standSize} className="icon-5" />

      <div>{standSize.label}</div>

      <div className="grid auto-cols-auto grid-flow-col items-center justify-end gap-2">
        <StandSizeBookingChip standSize={standSize} />
      </div>
    </BaseLink>
  )
}
