import { getLongLocation } from "@animeaux/core"
import {
  AdoptionOption,
  Diagnosis,
  Gender,
  ScreeningResult,
  Species,
  Status,
} from "@animeaux/prisma"
import { useLoaderData } from "@remix-run/react"
import { DateTime } from "luxon"

import { ADOPTION_OPTION_TRANSLATION } from "#i/animals/adoption.js"
import { PICK_UP_REASON_TRANSLATION } from "#i/animals/pick-up.js"
import {
  SCREENING_RESULT_ICON,
  SCREENING_RESULT_TRANSLATION,
} from "#i/animals/screening.js"
import {
  formatNextVaccinationDate,
  getNextVaccinationState,
  hasUpCommingSterilisation,
} from "#i/animals/situation/health.js"
import { STATUS_TRANSLATION, StatusIcon } from "#i/animals/status.js"
import { Action, ProseInlineAction } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { InlineHelper } from "#i/core/data-display/helper.js"
import { ItemList, SimpleItem } from "#i/core/data-display/item.js"
import {
  HIGHLIGHT_COMPONENTS,
  Markdown,
} from "#i/core/data-display/markdown.js"
import { Card } from "#i/core/layout/card.js"
import { Routes } from "#i/core/navigation.js"
import { DropdownSheet } from "#i/core/popovers/dropdown-sheet.js"
import { AvailabilityStatus } from "#i/foster-families/availability.js"
import { FosterFamilyAvatar } from "#i/foster-families/avatar.js"
import { Icon } from "#i/generated/icon.js"
import { Spacing } from "#i/generated/theme.js"
import { UserAvatar } from "#i/users/avatar.js"

import type { loader } from "./route.js"

export function SituationCard() {
  const { canEdit, animal, canSeeFosterFamilyDetails, canSeeManagerDetails } =
    useLoaderData<loader>()

  let vaccinationHelper: React.ReactNode

  if (animal.nextVaccinationDate != null) {
    const state = getNextVaccinationState(
      animal.nextVaccinationDate,
      animal.status,
    )

    switch (state) {
      case "past": {
        vaccinationHelper = (
          <InlineHelper variant="error" icon="icon-syringe-solid">
            Une vaccination était prévue{" "}
            {formatNextVaccinationDate(animal.nextVaccinationDate)}.
            <br />
            Pensez à mettre à jour la prochaine date.
          </InlineHelper>
        )

        break
      }

      case "up-comming": {
        vaccinationHelper = (
          <InlineHelper variant="warning" icon="icon-syringe-solid">
            Prochaine vaccination{" "}
            {formatNextVaccinationDate(animal.nextVaccinationDate)}.
          </InlineHelper>
        )
        break
      }
    }
  }

  return (
    <Card>
      <Card.Header>
        <Card.Title>Situation</Card.Title>

        {canEdit ? (
          <Action asChild variant="text">
            <BaseLink
              to={Routes.animals.id(animal.id).edit.situation.toString()}
            >
              Modifier
            </BaseLink>
          </Action>
        ) : null}
      </Card.Header>

      <Card.Content>
        {vaccinationHelper}

        {hasUpCommingSterilisation(animal) ? (
          <InlineHelper variant="warning" icon="icon-scissors-solid">
            Stérilisation à prévoir.
          </InlineHelper>
        ) : null}

        <ItemList>
          {animal.manager != null ? (
            <SimpleItem icon={<UserAvatar user={animal.manager} size="sm" />}>
              Est géré par{" "}
              {canSeeManagerDetails ? (
                <ProseInlineAction asChild>
                  <BaseLink to={Routes.users.id(animal.manager.id).toString()}>
                    {animal.manager.displayName}
                  </BaseLink>
                </ProseInlineAction>
              ) : (
                <strong className="text-body-emphasis">
                  {animal.manager.displayName}
                </strong>
              )}
            </SimpleItem>
          ) : null}

          <SimpleItem icon={<StatusIcon status={animal.status} />}>
            Est{" "}
            <strong className="text-body-emphasis">
              {STATUS_TRANSLATION[animal.status]}
            </strong>
            {animal.status === Status.ADOPTED && animal.adoptionDate != null ? (
              <>
                {" "}
                depuis le{" "}
                <strong className="text-body-emphasis">
                  {DateTime.fromISO(animal.adoptionDate).toLocaleString(
                    DateTime.DATE_FULL,
                  )}
                </strong>
              </>
            ) : null}
            {animal.status === Status.ADOPTED &&
            animal.adoptionOption != null &&
            animal.adoptionOption !== AdoptionOption.UNKNOWN ? (
              <>
                {" "}
                (
                {ADOPTION_OPTION_TRANSLATION[
                  animal.adoptionOption
                ].toLowerCase()}
                )
              </>
            ) : null}
            {animal.status === Status.FREE && animal.freeCity != null ? (
              <>
                {" "}
                à{" "}
                <strong className="text-body-emphasis">
                  {animal.freeCity}
                </strong>
              </>
            ) : null}
          </SimpleItem>

          {animal.status === Status.FREE && animal.freeComment != null ? (
            <SimpleItem icon={<Icon href="icon-comment-solid" />}>
              {animal.freeComment}
            </SimpleItem>
          ) : null}

          {animal.fosterFamily != null ? (
            <DropdownSheet>
              <SimpleItem
                icon={
                  <FosterFamilyAvatar
                    fosterFamily={animal.fosterFamily}
                    size="sm"
                  />
                }
              >
                En FA chez{" "}
                <DropdownSheet.Trigger asChild>
                  <ProseInlineAction>
                    {animal.fosterFamily.displayName}
                  </ProseInlineAction>
                </DropdownSheet.Trigger>
              </SimpleItem>

              <DropdownSheet.Portal>
                <DropdownSheet.Content
                  side="bottom"
                  sideOffset={Spacing.unitPx * 2}
                  collisionPadding={Spacing.unitPx * 2}
                >
                  <div className="grid grid-cols-auto-fr items-center gap-2">
                    <FosterFamilyAvatar
                      fosterFamily={animal.fosterFamily}
                      size="md"
                    />
                    <div className="flex flex-col">
                      <span>{animal.fosterFamily.displayName}</span>
                      <AvailabilityStatus
                        availability={animal.fosterFamily.availability}
                      />
                    </div>
                  </div>

                  <hr className="border-t border-bordure-ligne" />

                  <ul className="flex flex-col">
                    <SimpleItem icon={<Icon href="icon-phone-solid" />}>
                      {animal.fosterFamily.phone}
                    </SimpleItem>
                    <SimpleItem icon={<Icon href="icon-envelope-solid" />}>
                      {animal.fosterFamily.email}
                    </SimpleItem>
                    <SimpleItem icon={<Icon href="icon-location-dot-solid" />}>
                      {getLongLocation(animal.fosterFamily)}
                    </SimpleItem>
                  </ul>

                  {canSeeFosterFamilyDetails ? (
                    <>
                      <hr className="border-t border-bordure-ligne" />
                      <BaseLink
                        to={Routes.fosterFamilies
                          .id(animal.fosterFamily.id)
                          .toString()}
                        className="grid cursor-pointer grid-cols-auto-fr items-center rounded-2 pr-3 text-left text-texte-secondaire transition-colors ease-in-out hover:bg-charte-creme focus-visible:focus-ring active:bg-charte-creme"
                      >
                        <span className="flex size-10 items-center justify-center icon-5">
                          <Icon href="icon-ellipsis-solid" />
                        </span>

                        <span className="text-body-emphasis">
                          Voir plus d’informations
                        </span>
                      </BaseLink>
                    </>
                  ) : null}
                </DropdownSheet.Content>
              </DropdownSheet.Portal>
            </DropdownSheet>
          ) : null}

          {animal.isSterilized != null &&
          animal.isSterilizationMandatory != null ? (
            <SimpleItem icon={<Icon href="icon-scissors-solid" />}>
              {animal.isSterilized ? (
                <>
                  Est{" "}
                  <strong className="text-body-emphasis">
                    {animal.gender === Gender.FEMALE
                      ? "stérilisée"
                      : "stérilisé"}
                  </strong>
                </>
              ) : animal.isSterilizationMandatory ? (
                <>
                  N’est{" "}
                  <strong className="text-body-emphasis">
                    pas{" "}
                    {animal.gender === Gender.FEMALE
                      ? "stérilisée"
                      : "stérilisé"}
                  </strong>
                </>
              ) : (
                <>
                  Ne sera{" "}
                  <strong className="text-body-emphasis">
                    pas{" "}
                    {animal.gender === Gender.FEMALE
                      ? "stérilisée"
                      : "stérilisé"}
                  </strong>
                </>
              )}
            </SimpleItem>
          ) : null}

          {animal.nextVaccinationDate != null ? (
            <SimpleItem icon={<Icon href="icon-syringe-solid" />}>
              Prochaine vaccination le{" "}
              <strong className="text-body-emphasis">
                {DateTime.fromISO(animal.nextVaccinationDate).toLocaleString(
                  DateTime.DATE_FULL,
                )}
              </strong>
            </SimpleItem>
          ) : null}

          {animal.isVaccinationMandatory === false ? (
            <SimpleItem icon={<Icon href="icon-syringe-solid" />}>
              Ne sera{" "}
              <strong className="text-body-emphasis">
                pas {animal.gender === Gender.FEMALE ? "vaccinée" : "vacciné"}
              </strong>
            </SimpleItem>
          ) : null}

          {animal.species === Species.CAT &&
          animal.screeningFiv !== ScreeningResult.UNKNOWN ? (
            <SimpleItem
              icon={
                <Icon
                  href={SCREENING_RESULT_ICON[animal.screeningFiv]}
                  className={
                    animal.screeningFiv === ScreeningResult.NEGATIVE
                      ? "text-texte-succes"
                      : "text-texte-danger"
                  }
                />
              }
            >
              Est{" "}
              <strong className="text-body-emphasis">
                {
                  SCREENING_RESULT_TRANSLATION[animal.screeningFiv][
                    animal.gender
                  ]
                }
              </strong>{" "}
              au FIV
            </SimpleItem>
          ) : null}

          {animal.species === Species.CAT &&
          animal.screeningFelv !== ScreeningResult.UNKNOWN ? (
            <SimpleItem
              icon={
                <Icon
                  href={SCREENING_RESULT_ICON[animal.screeningFelv]}
                  className={
                    animal.screeningFelv === ScreeningResult.NEGATIVE
                      ? "text-texte-succes"
                      : "text-texte-danger"
                  }
                />
              }
            >
              Est{" "}
              <strong className="text-body-emphasis">
                {
                  SCREENING_RESULT_TRANSLATION[animal.screeningFelv][
                    animal.gender
                  ]
                }
              </strong>{" "}
              au FeLV
            </SimpleItem>
          ) : null}

          <DiagnosisItem />

          <SimpleItem icon={<Icon href="icon-hand-holding-heart-solid" />}>
            {animal.gender === Gender.FEMALE
              ? "Prise en charge le"
              : "Pris en charge le"}{" "}
            <strong className="text-body-emphasis">
              {DateTime.fromISO(animal.pickUpDate).toLocaleString(
                DateTime.DATE_FULL,
              )}
            </strong>
            {animal.pickUpLocation != null ? (
              <>
                <br />à{" "}
                <strong className="text-body-emphasis">
                  {animal.pickUpLocation}
                </strong>
              </>
            ) : null}
            <br />
            suite à{" "}
            <strong className="text-body-emphasis">
              {PICK_UP_REASON_TRANSLATION[animal.pickUpReason]}
            </strong>
          </SimpleItem>
        </ItemList>
      </Card.Content>
    </Card>
  )
}

function DiagnosisItem() {
  const { animal } = useLoaderData<loader>()

  if (
    animal.species !== Species.DOG ||
    animal.diagnosis == null ||
    animal.diagnosis == Diagnosis.NOT_APPLICABLE
  ) {
    return null
  }

  return (
    <SimpleItem icon={DIAGNOSIS_ICON[animal.diagnosis]}>
      <Markdown components={HIGHLIGHT_COMPONENTS}>
        {DIAGNOSIS_TEXT[animal.diagnosis][animal.gender]}
      </Markdown>
    </SimpleItem>
  )
}

const DIAGNOSIS_ICON: Record<
  Exclude<Diagnosis, typeof Diagnosis.NOT_APPLICABLE>,
  React.ReactNode
> = {
  [Diagnosis.CATEGORIZED]: (
    <Icon href="icon-shield-dog-solid" className="text-texte-danger" />
  ),
  [Diagnosis.UNCATEGORIZED]: (
    <Icon href="icon-shield-dog-solid" className="text-texte-succes" />
  ),
  [Diagnosis.UNKNOWN]: <Icon href="icon-shield-dog-solid" />,
}

const DIAGNOSIS_TEXT: Record<
  Exclude<Diagnosis, typeof Diagnosis.NOT_APPLICABLE>,
  Record<Gender, string>
> = {
  [Diagnosis.CATEGORIZED]: {
    [Gender.FEMALE]: "Est **catégorisée**",
    [Gender.MALE]: "Est **catégorisé**",
  },
  [Diagnosis.UNCATEGORIZED]: {
    [Gender.FEMALE]: "Est **non catégorisée**",
    [Gender.MALE]: "Est **non catégorisé**",
  },
  [Diagnosis.UNKNOWN]: {
    [Gender.FEMALE]: "Diagnose **à faire**",
    [Gender.MALE]: "Diagnose **à faire**",
  },
}
