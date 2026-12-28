import type { SerializeFrom } from "@remix-run/node"

import { BaseLink } from "#i/core/base-link.js"
import { Routes } from "#i/core/navigation.js"
import { DividerTypeAvailabilityChip } from "#i/show/divider-type/availability-chip.js"
import { DividerTypeAvailabilityIcon } from "#i/show/divider-type/availability-icon.js"

import type { loader } from "./route.js"

type DividerType = SerializeFrom<typeof loader>["dividerTypes"][number]

export function DividerTypeItem({ dividerType }: { dividerType: DividerType }) {
  return (
    <BaseLink
      to={Routes.show.dividerTypes.id(dividerType.id).toString()}
      className="col-span-full grid min-h-10 grid-cols-subgrid items-center border-t border-bordure-ligne px-1 py-2 first:border-t-0 hover:bg-charte-creme focus-visible:z-10 focus-visible:focus-ring md:px-3"
    >
      <DividerTypeAvailabilityIcon
        dividerType={dividerType}
        className="icon-5"
      />

      <div>{dividerType.label}</div>

      <div className="grid auto-cols-auto grid-flow-col items-center justify-end gap-2">
        <DividerTypeAvailabilityChip dividerType={dividerType} />
      </div>
    </BaseLink>
  )
}
