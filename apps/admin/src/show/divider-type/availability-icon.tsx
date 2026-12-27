import { cn } from "@animeaux/core"

import type { IconName } from "#i/generated/icon.js"
import { Icon } from "#i/generated/icon.js"
import type { ShowDividerTypeAvailability } from "#i/show/divider-type/availability.js"
import { formatAvailability } from "#i/show/divider-type/availability.js"

export function DividerTypeAvailabilityIcon({
  dividerType,
  className,
}: {
  dividerType: ShowDividerTypeAvailability
  className?: string
}) {
  let colorClassName: string
  let href: IconName

  if (dividerType.ratio === 0) {
    href = "icon-circle-light"
    colorClassName = cn("text-texte-secondaire")
  } else if (dividerType.ratio < 0.33) {
    href = "icon-circle-progress-1-solid"
    colorClassName = cn("text-texte-lien")
  } else if (dividerType.ratio < 0.66) {
    href = "icon-circle-progress-2-solid"
    colorClassName = cn("text-statut-bleu-clair")
  } else if (dividerType.ratio < 1) {
    href = "icon-circle-progress-3-solid"
    colorClassName = cn("text-statut-vert")
  } else if (dividerType.ratio === 1) {
    href = "icon-circle-check-solid"
    colorClassName = cn("text-texte-succes")
  } else {
    href = "icon-circle-exclamation-solid"
    colorClassName = cn("text-texte-danger")
  }

  return (
    <span
      title={`Utilisation : ${formatAvailability(dividerType)}`}
      className={cn(colorClassName, className)}
    >
      <Icon href={href} />
    </span>
  )
}
