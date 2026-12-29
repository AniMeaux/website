import { cn } from "@animeaux/core"

import { Chip } from "#i/core/data-display/chip.js"

export function MainPictureChip({ className }: { className?: string }) {
  return (
    <Chip
      variant="primary"
      color="yellow"
      title="Photo principale"
      className={cn("pointer-events-none", className)}
    >
      Principale
    </Chip>
  )
}
