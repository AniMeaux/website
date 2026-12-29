import type { FosterFamily, User } from "@animeaux/prisma"
import { Gender } from "@animeaux/prisma"
import { useOptimisticSearchParams } from "@animeaux/search-params-io"
import { DateTime } from "luxon"

import { ADOPTION_OPTION_TRANSLATION } from "#i/animals/adoption.js"
import { AGE_TRANSLATION } from "#i/animals/age.js"
import { GENDER_TRANSLATION } from "#i/animals/gender.js"
import { PICK_UP_REASON_TRANSLATION } from "#i/animals/pick-up.js"
import { SCREENING_RESULT_TRANSLATION } from "#i/animals/screening.js"
import {
  AnimalDietFilter,
  AnimalIdentification,
  AnimalSearchParams,
  AnimalSterilization,
  AnimalTabSearchParams,
  AnimalVaccination,
} from "#i/animals/search-params.js"
import { DIAGNOSIS_TRANSLATION } from "#i/animals/situation/diagnosis.js"
import { SPECIES_TRANSLATION } from "#i/animals/species.js"
import { STATUS_TRANSLATION } from "#i/animals/status.js"
import { getAnimalTab } from "#i/animals/tab.js"
import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { PageSearchParams } from "#i/core/search-params.js"
import { Icon } from "#i/generated/icon.js"

type AppliedFilter = {
  key: string
  /** Missing when the filter has a single value. */
  value?: string
  label: string
}

/** The filters applied to the list, each of them can be removed. */
export function AnimalAppliedFilters({
  currentUser,
  managers,
  fosterFamilies,
}: {
  currentUser: Pick<User, "groups">
  managers: Pick<User, "displayName" | "id">[]
  fosterFamilies: Pick<FosterFamily, "displayName" | "id">[]
}) {
  const [searchParams] = useOptimisticSearchParams()
  const tab = getAnimalTab(searchParams, currentUser)

  const appliedFilters = getAppliedFilters(searchParams, {
    managers,
    fosterFamilies,
  })

  if (appliedFilters.length === 0) {
    return null
  }

  function getSearchWithout({ key, value }: AppliedFilter) {
    const to = new URLSearchParams(searchParams)
    to.delete(key, value)
    to.delete(PageSearchParams.keys.page)

    // The default tab depends on the filters.
    AnimalTabSearchParams.set(to, { tab })

    return to.toString()
  }

  return (
    <ul aria-label="Filtres appliqués" className="flex flex-wrap gap-2">
      {appliedFilters.map((filter) => (
        <li key={`${filter.key}-${filter.value}`} className="flex max-w-full">
          <BaseLink
            replace
            to={{ search: getSearchWithout(filter) }}
            title={`Retirer le filtre ${filter.label}`}
            aria-label={`Retirer le filtre ${filter.label}`}
            className="flex min-h-10 max-w-full items-center gap-2 rounded-full bg-doux-bleu px-3 text-body-emphasis transition-colors ease-in-out focus-ring-spaced hover:bg-doux-gris focus-visible:focus-ring"
          >
            <span className="truncate">{filter.label}</span>
            <Icon href="icon-x-mark-solid" className="flex-none icon-3.5" />
          </BaseLink>
        </li>
      ))}

      <li className="flex min-h-10 items-center px-1">
        <Action asChild variant="text">
          <BaseLink
            replace
            to={{ search: AnimalTabSearchParams.format({ tab }) }}
          >
            Tout effacer
          </BaseLink>
        </Action>
      </li>
    </ul>
  )
}

function getAppliedFilters(
  searchParams: URLSearchParams,
  {
    managers,
    fosterFamilies,
  }: {
    managers: Pick<User, "displayName" | "id">[]
    fosterFamilies: Pick<FosterFamily, "displayName" | "id">[]
  },
): AppliedFilter[] {
  const { keys } = AnimalSearchParams
  const filters = AnimalSearchParams.parse(searchParams)

  function fromValues<TValue extends string>(
    key: string,
    values: Set<TValue>,
    getLabel: (value: TValue) => string,
  ): AppliedFilter[] {
    return Array.from(values, (value) => ({
      key,
      value,
      label: getLabel(value),
    }))
  }

  function fromValue<TValue>(
    key: string,
    value: undefined | TValue,
    getLabel: (value: TValue) => string,
  ): AppliedFilter[] {
    return value == null ? [] : [{ key, label: getLabel(value) }]
  }

  return [
    ...fromValue(
      keys.nameOrAlias,
      filters.nameOrAlias,
      (name) => `« ${name} »`,
    ),
    ...fromValues(
      keys.species,
      filters.species,
      (species) => SPECIES_TRANSLATION[species],
    ),
    ...fromValues(
      keys.statuses,
      filters.statuses,
      (status) => STATUS_TRANSLATION[status],
    ),
    ...fromValues(keys.ages, filters.ages, (age) => AGE_TRANSLATION[age]),
    ...fromValue(
      keys.birthdateStart,
      filters.birthdateStart,
      (date) => `Né à partir du ${formatDate(date)}`,
    ),
    ...fromValue(
      keys.birthdateEnd,
      filters.birthdateEnd,
      (date) => `Né jusqu’au ${formatDate(date)}`,
    ),
    ...fromValues(
      keys.genders,
      filters.genders,
      (gender) => GENDER_TRANSLATION[gender],
    ),
    ...fromValues(
      keys.pickUpReasons,
      filters.pickUpReasons,
      (reason) => PICK_UP_REASON_TRANSLATION[reason],
    ),
    ...fromValue(
      keys.pickUpDateStart,
      filters.pickUpDateStart,
      (date) => `Pris en charge à partir du ${formatDate(date)}`,
    ),
    ...fromValue(
      keys.pickUpDateEnd,
      filters.pickUpDateEnd,
      (date) => `Pris en charge jusqu’au ${formatDate(date)}`,
    ),
    ...fromValues(
      keys.pickUpLocations,
      filters.pickUpLocations,
      (location) => location,
    ),
    ...fromValues(
      keys.sterilizations,
      filters.sterilizations,
      (sterilization) => STERILIZATION_LABEL[sterilization],
    ),
    ...fromValues(
      keys.vaccinations,
      filters.vaccinations,
      (vaccination) => VACCINATION_LABEL[vaccination],
    ),
    ...fromValue(
      keys.nextVaccinationDateStart,
      filters.nextVaccinationDateStart,
      (date) => `Vaccination à partir du ${formatDate(date)}`,
    ),
    ...fromValue(
      keys.nextVaccinationDateEnd,
      filters.nextVaccinationDateEnd,
      (date) => `Vaccination jusqu’au ${formatDate(date)}`,
    ),
    ...fromValues(
      keys.fivResults,
      filters.fivResults,
      (result) => `FIV : ${SCREENING_RESULT_TRANSLATION[result][Gender.MALE]}`,
    ),
    ...fromValues(
      keys.felvResults,
      filters.felvResults,
      (result) => `FeLV : ${SCREENING_RESULT_TRANSLATION[result][Gender.MALE]}`,
    ),
    ...fromValues(
      keys.diagnosis,
      filters.diagnosis,
      (diagnosis) =>
        `Diagnose : ${DIAGNOSIS_TRANSLATION[diagnosis][Gender.MALE]}`,
    ),
    ...fromValues(keys.diets, filters.diets, (diet) => DIET_LABEL[diet]),
    ...fromValues(
      keys.identification,
      filters.identification,
      (identification) => IDENTIFICATION_LABEL[identification],
    ),
    ...fromValue(
      keys.iCadNumber,
      filters.iCadNumber,
      (iCadNumber) => `I-CAD : ${iCadNumber}`,
    ),
    ...fromValues(
      keys.adoptionOptions,
      filters.adoptionOptions,
      (option) => ADOPTION_OPTION_TRANSLATION[option],
    ),
    ...fromValue(
      keys.adoptionDateStart,
      filters.adoptionDateStart,
      (date) => `Adopté à partir du ${formatDate(date)}`,
    ),
    ...fromValue(
      keys.adoptionDateEnd,
      filters.adoptionDateEnd,
      (date) => `Adopté jusqu’au ${formatDate(date)}`,
    ),
    ...fromValues(
      keys.fosterFamiliesId,
      filters.fosterFamiliesId,
      (id) =>
        fosterFamilies.find((fosterFamily) => fosterFamily.id === id)
          ?.displayName ?? "Famille d’accueil",
    ),
    ...fromValues(
      keys.managersId,
      filters.managersId,
      (id) =>
        managers.find((manager) => manager.id === id)?.displayName ??
        "Gestionnaire",
    ),
  ]
}

function formatDate(date: Date) {
  return DateTime.fromJSDate(date).toLocaleString(DateTime.DATE_MED)
}

const STERILIZATION_LABEL: Record<AnimalSterilization, string> = {
  [AnimalSterilization.YES]: "Stérilisé",
  [AnimalSterilization.NO]: "Non stérilisé",
  [AnimalSterilization.TO_PLAN]: "Stérilisation à prévoir",
  [AnimalSterilization.NOT_MANDATORY]: "Ne sera pas stérilisé",
}

const VACCINATION_LABEL: Record<AnimalVaccination, string> = {
  [AnimalVaccination.NONE_PLANNED]: "Aucune vaccination prévue",
  [AnimalVaccination.NOT_MANDATORY]: "Ne sera pas vacciné",
}

const DIET_LABEL: Record<AnimalDietFilter, string> = {
  [AnimalDietFilter.SPECIFIC]: "Alimentation spécifique",
}

const IDENTIFICATION_LABEL: Record<AnimalIdentification, string> = {
  [AnimalIdentification.NO_ICAD_NUMBER]: "Sans I-CAD",
}
