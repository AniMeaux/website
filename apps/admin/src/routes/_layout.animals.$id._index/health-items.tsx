import { Diagnosis, Gender, ScreeningResult, Species } from "@animeaux/prisma"
import { useLoaderData } from "@remix-run/react"
import { DateTime } from "luxon"

import {
  SCREENING_RESULT_ICON,
  SCREENING_RESULT_TRANSLATION,
} from "#i/animals/screening.js"
import {
  DIET_PRESCRIBER_TRANSLATION,
  isDietOver,
} from "#i/animals/situation/diet.js"
import {
  formatNextVaccinationDate,
  getNextVaccinationState,
  hasUpCommingSterilisation,
} from "#i/animals/situation/health.js"
import { InlineHelper } from "#i/core/data-display/helper.js"
import { SimpleItem } from "#i/core/data-display/item.js"
import {
  HIGHLIGHT_COMPONENTS,
  Markdown,
} from "#i/core/data-display/markdown.js"
import { Icon } from "#i/generated/icon.js"

import type { loader } from "./route.js"

export function HealthHelpers() {
  const { animal } = useLoaderData<loader>()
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
    <>
      {vaccinationHelper}

      {hasUpCommingSterilisation(animal) ? (
        <InlineHelper variant="warning" icon="icon-scissors-solid">
          Stérilisation à prévoir.
        </InlineHelper>
      ) : null}
    </>
  )
}

export function SterilizationItem() {
  const { animal } = useLoaderData<loader>()

  if (animal.isSterilized == null || animal.isSterilizationMandatory == null) {
    return null
  }

  return (
            <SimpleItem icon={<Icon href="icon-scissors-solid" />}>
              {animal.isSterilized ? (
                <>
                  Est{" "}
                  <strong className="text-body-emphasis">
                    {animal.gender === Gender.FEMALE
                      ? "stérilisée"
                      : "stérilisé"}
                  </strong>
                  <DateSuffix date={animal.sterilizationDate} />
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
  )
}

export function NextVaccinationItem() {
  const { animal } = useLoaderData<loader>()

  return (
    <>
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

    </>
  )
}

export function ScreeningItems() {
  const { animal } = useLoaderData<loader>()

  if (animal.species !== Species.CAT) {
    return null
  }

  return (
    <>
      <ScreeningItem
        label="FIV"
        result={animal.screeningFiv}
        date={animal.screeningFivDate}
      />
      <ScreeningItem
        label="FeLV"
        result={animal.screeningFelv}
        date={animal.screeningFelvDate}
      />
    </>
  )
}

function ScreeningItem({
  label,
  result,
  date,
}: {
  label: string
  result: ScreeningResult
  date?: null | string
}) {
  const { animal } = useLoaderData<loader>()

  if (result === ScreeningResult.UNKNOWN) {
    return null
  }

  return (
    <SimpleItem
      icon={
        <Icon
          href={SCREENING_RESULT_ICON[result]}
          className={
            result === ScreeningResult.NEGATIVE
              ? "text-texte-succes"
              : "text-texte-danger"
          }
        />
      }
    >
      Est{" "}
      <strong className="text-body-emphasis">
        {SCREENING_RESULT_TRANSLATION[result][animal.gender]}
      </strong>{" "}
      au {label}
      <DateSuffix date={date} />
    </SimpleItem>
  )
}

/** Volunteers don't receive the dates. */
function DateSuffix({ date }: { date?: null | string }) {
  return date == null ? null : <>, le {formatDate(date)}</>
}

export function DiagnosisItem() {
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
      <DateSuffix date={animal.diagnosisDate} />
      {animal.diagnosisVeterinarian != null ? (
        <>
          <br />
          par {animal.diagnosisVeterinarian}
        </>
      ) : null}
    </SimpleItem>
  )
}

export function DietItem() {
  const { animal } = useLoaderData<loader>()

  if (animal.diet == null) {
    return null
  }

  const { diet } = animal

  if (!diet.isSpecific) {
    return (
      <SimpleItem icon={<Icon href="icon-bowl-food-solid" />}>
        Pas d’alimentation spécifique
      </SimpleItem>
    )
  }

  const period = [
    diet.startDate == null ? null : `depuis le ${formatDate(diet.startDate)}`,
    diet.endDate == null ? null : `jusqu’au ${formatDate(diet.endDate)}`,
  ]
    .filter((date) => date != null)
    .join(" ")

  return (
    <SimpleItem icon={<Icon href="icon-bowl-food-solid" />}>
      Alimentation spécifique{isDietOver(diet) ? " (terminée)" : null} :{" "}
      <strong className="text-body-emphasis">{diet.food}</strong>
      {diet.quantity != null ? `, ${diet.quantity}` : null}
      {diet.prescribedBy != null ? (
        <>
          <br />
          prescrite par :{" "}
          <strong className="text-body-emphasis">
            {DIET_PRESCRIBER_TRANSLATION[diet.prescribedBy]}
          </strong>
        </>
      ) : null}
      {period !== "" ? (
        <>
          <br />
          {period}
        </>
      ) : null}
      {diet.reason != null ? (
        <>
          <br />
          <span className="whitespace-pre-line">{diet.reason}</span>
        </>
      ) : null}
    </SimpleItem>
  )
}

export function formatDate(date: string) {
  return DateTime.fromISO(date).toLocaleString(DateTime.DATE_FULL)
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
