import { cn } from "@animeaux/core"

import type { IconName } from "#i/generated/icon.js"
import { Icon } from "#i/generated/icon.js"

export enum AgreementValue {
  TRUE = "TRUE",
  FALSE = "FALSE",
  UNKNOWN = "UNKNOWN",
}

export const AGREEMENT_TRANSLATION: Record<AgreementValue, string> = {
  [AgreementValue.TRUE]: "Oui",
  [AgreementValue.FALSE]: "Non",
  [AgreementValue.UNKNOWN]: "Inconnu",
}

export const SORTED_AGREEMENTS = [
  AgreementValue.TRUE,
  AgreementValue.FALSE,
  AgreementValue.UNKNOWN,
]

type Entity = "babies" | "cats" | "dogs"

export function AgreementItem({
  entity,
  value,
}: {
  entity: Entity
  value: boolean | null
}) {
  const agreement = agreementFromBoolean(value)

  return (
    <li
      className={cn(
        "flex flex-col items-center justify-center gap-1 rounded-2 p-3",
        AGREEMENT_CLASS_NAMES[agreement],
      )}
    >
      <Icon href={ICONS[entity][agreement]} className="icon-7.5" />
      <span className="text-body-emphasis">
        {AGREEMENT_TRANSLATION[agreement]}
      </span>
    </li>
  )
}

const AGREEMENT_CLASS_NAMES: Record<AgreementValue, string> = {
  [AgreementValue.TRUE]: cn("bg-doux-vert text-texte-succes"),
  [AgreementValue.FALSE]: cn("bg-doux-rouge text-texte-danger"),
  [AgreementValue.UNKNOWN]: cn("bg-doux-gris text-texte-secondaire"),
}

const ICONS: Record<Entity, Record<AgreementValue, IconName>> = {
  babies: {
    [AgreementValue.TRUE]: "icon-baby-circle-check-solid",
    [AgreementValue.FALSE]: "icon-baby-circle-x-mark-solid",
    [AgreementValue.UNKNOWN]: "icon-baby-circle-question-solid",
  },
  cats: {
    [AgreementValue.TRUE]: "icon-cat-circle-check-solid",
    [AgreementValue.FALSE]: "icon-cat-circle-x-mark-solid",
    [AgreementValue.UNKNOWN]: "icon-cat-circle-question-solid",
  },
  dogs: {
    [AgreementValue.TRUE]: "icon-dog-circle-check-solid",
    [AgreementValue.FALSE]: "icon-dog-circle-x-mark-solid",
    [AgreementValue.UNKNOWN]: "icon-dog-circle-question-solid",
  },
}

export function agreementToBoolean(value: AgreementValue) {
  const values: Record<AgreementValue, boolean | null> = {
    [AgreementValue.TRUE]: true,
    [AgreementValue.FALSE]: false,
    [AgreementValue.UNKNOWN]: null,
  }

  return values[value]
}

export function agreementFromBoolean(value: boolean | null) {
  return value == null
    ? AgreementValue.UNKNOWN
    : value
      ? AgreementValue.TRUE
      : AgreementValue.FALSE
}
