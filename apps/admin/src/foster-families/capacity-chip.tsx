import type { ChipColor } from "#i/core/data-display/chip.js"
import { Chip } from "#i/core/data-display/chip.js"
import type { CapacityLevel } from "#i/foster-families/capacity.js"
import {
  getCapacity,
  MAX_CAT_AND_DOG_COUNT,
} from "#i/foster-families/capacity.js"

export function CapacityChip({
  fosterFamily,
}: {
  fosterFamily: Parameters<typeof getCapacity>[0]
}) {
  const { isExact, level, total } = getCapacity(fosterFamily)

  // Don't let think there is room when animals of the family are unknown.
  if (!isExact && level === "available") {
    return null
  }

  return (
    <Chip
      variant="secondary"
      color={LEVEL_COLOR[level]}
      title={`${isExact ? "" : "Au moins "}${total} chats et chiens sur ${MAX_CAT_AND_DOG_COUNT}`}
      className="flex-none"
    >
      {isExact ? null : "≥ "}
      {total}/{MAX_CAT_AND_DOG_COUNT}
    </Chip>
  )
}

const LEVEL_COLOR: Record<CapacityLevel, ChipColor> = {
  available: "grey",
  "almost-full": "orange",
  full: "red",
  exceeded: "red",
}
