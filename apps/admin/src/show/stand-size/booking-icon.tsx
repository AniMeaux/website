import { cn } from "@animeaux/core"

import type { IconName } from "#i/generated/icon.js"
import { Icon } from "#i/generated/icon.js"
import type { ShowStandSizeBooking } from "#i/show/stand-size/booking.js"
import { formatBooking } from "#i/show/stand-size/booking.js"

export function StandSizeBookingIcon({
  standSize,
  className,
}: {
  standSize: ShowStandSizeBooking
  className?: string
}) {
  let colorClassName: string
  let href: IconName

  if (standSize.ratio === 0) {
    href = "icon-circle-light"
    colorClassName = cn("text-texte-secondaire")
  } else if (standSize.ratio < 0.33) {
    href = "icon-circle-progress-1-solid"
    colorClassName = cn("text-texte-lien")
  } else if (standSize.ratio < 0.66) {
    href = "icon-circle-progress-2-solid"
    colorClassName = cn("text-statut-bleu-clair")
  } else if (standSize.ratio < 1) {
    href = "icon-circle-progress-3-solid"
    colorClassName = cn("text-statut-vert")
  } else if (standSize.ratio === 1) {
    href = "icon-circle-check-solid"
    colorClassName = cn("text-texte-succes")
  } else {
    href = "icon-circle-exclamation-solid"
    colorClassName = cn("text-texte-danger")
  }

  return (
    <span
      title={`Remplissage : ${formatBooking(standSize)}`}
      className={cn(colorClassName, className)}
    >
      <Icon href={href} />
    </span>
  )
}
