import type { SerializeFrom } from "@remix-run/node"

import { BaseLink } from "#i/core/base-link.js"
import { Chip } from "#i/core/data-display/chip.js"
import { Routes } from "#i/core/navigation.js"
import { StandSizeBookingChip } from "#i/show/stand-size/booking-chip.js"
import { StandSizeBookingIcon } from "#i/show/stand-size/booking-icon.js"

import type { loader } from "./route.js"

type StandSize = SerializeFrom<typeof loader>["standSizes"][number]

export function StandSizeItem({ standSize }: { standSize: StandSize }) {
  return (
    <BaseLink
      to={Routes.show.standSizes.id(standSize.id).toString()}
      className="col-span-full grid min-h-10 grid-cols-subgrid items-center border-t border-bordure-ligne px-1 py-2 first:border-t-0 hover:bg-charte-creme focus-visible:z-10 focus-visible:focus-ring md:px-3"
    >
      <StandSizeBookingIcon standSize={standSize} className="icon-5" />

      <div>{standSize.label}</div>

      <div className="grid auto-cols-auto grid-flow-col items-center justify-end gap-2">
        {!standSize.isVisible ? (
          <Chip variant="secondary" color="orange" icon="icon-eye-slash-light">
            <span className="hidden @lg/card-content:inline">Privée</span>
          </Chip>
        ) : null}

        <StandSizeBookingChip standSize={standSize} />
      </div>
    </BaseLink>
  )
}
