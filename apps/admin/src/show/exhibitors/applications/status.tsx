import { cn, orderEnumBy } from "@animeaux/core"
import { ShowExhibitorApplicationStatus } from "@animeaux/prisma"

import type { IconName } from "#i/generated/icon.js"
import { Icon } from "#i/generated/icon.js"

export const TRANSLATION_BY_APPLICATION_STATUS: Record<
  ShowExhibitorApplicationStatus,
  string
> = {
  [ShowExhibitorApplicationStatus.REFUSED]: "Refusée",
  [ShowExhibitorApplicationStatus.UNTREATED]: "Non traitée",
  [ShowExhibitorApplicationStatus.VALIDATED]: "Validée",
  [ShowExhibitorApplicationStatus.WAITING_LIST]: "Sur liste d’attente",
}

export const SORTED_STATUSES = orderEnumBy(
  Object.values(ShowExhibitorApplicationStatus),
  (status) => TRANSLATION_BY_APPLICATION_STATUS[status],
)

export function ApplicationStatusIcon({
  status,
  className,
}: {
  status: ShowExhibitorApplicationStatus
  className?: string
}) {
  return (
    <span
      title={TRANSLATION_BY_APPLICATION_STATUS[status]}
      className={className}
    >
      <Icon
        href={ICON_NAME_BY_STATUS[status]}
        className={ICON_CLASS_NAMES_BY_STATUS[status]}
      />
    </span>
  )
}

const ICON_NAME_BY_STATUS: Record<ShowExhibitorApplicationStatus, IconName> = {
  [ShowExhibitorApplicationStatus.REFUSED]: "icon-circle-x-solid",
  [ShowExhibitorApplicationStatus.UNTREATED]: "icon-circle-light",
  [ShowExhibitorApplicationStatus.VALIDATED]: "icon-circle-check-solid",
  [ShowExhibitorApplicationStatus.WAITING_LIST]: "icon-clock-solid",
}

const ICON_CLASS_NAMES_BY_STATUS: Record<
  ShowExhibitorApplicationStatus,
  string
> = {
  [ShowExhibitorApplicationStatus.REFUSED]: cn("text-texte-danger"),
  [ShowExhibitorApplicationStatus.UNTREATED]: cn("text-charte-marine"),
  [ShowExhibitorApplicationStatus.VALIDATED]: cn("text-texte-succes"),
  [ShowExhibitorApplicationStatus.WAITING_LIST]: cn("text-statut-orange"),
}
