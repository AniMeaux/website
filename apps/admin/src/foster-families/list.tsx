import { getShortLocation } from "@animeaux/core"
import type { Animal, FosterFamily } from "@animeaux/prisma"
import { FosterFamilyAvailability } from "@animeaux/prisma"
import type { SerializeFrom } from "@remix-run/node"
import { DateTime } from "luxon"

import { AnimalAvatar } from "#i/animals/avatar.js"
import {
  SORTED_SPECIES,
  SPECIES_PLURAL_TRANSLATION,
} from "#i/animals/species.js"
import { BaseLink } from "#i/core/base-link.js"
import { Routes } from "#i/core/navigation.js"
import { FosterFamilyVisibilityChips } from "#i/foster-families/availability.js"
import { FosterFamilyAvatar } from "#i/foster-families/avatar.js"

type FosterFamilyListItem = SerializeFrom<
  Pick<
    FosterFamily,
    | "availability"
    | "availabilityExpirationDate"
    | "city"
    | "displayName"
    | "emergencies"
    | "id"
    | "isArchived"
    | "isBanned"
    | "speciesToHost"
    | "zipCode"
  > & {
    _count: { fosterAnimals: number }
    fosterAnimals: Pick<Animal, "avatar" | "id" | "name">[]
  }
>

type FosterFamilyListProps = {
  fosterFamilies: FosterFamilyListItem[]
  /** To come back to the same page of the list after a deletion. */
  listSearch: string
}

/** A table when there is enough space, compact rows otherwise. */
export function FosterFamilyList(props: FosterFamilyListProps) {
  return (
    <>
      <FosterFamilyTable {...props} />
      <FosterFamilyRows {...props} />
    </>
  )
}

function FosterFamilyTable({
  fosterFamilies,
  listSearch,
}: FosterFamilyListProps) {
  return (
    <table className="hidden w-full table-fixed text-left @xl/card-content:table">
      <thead>
        <tr className="border-b border-bordure-ligne text-caption-emphasis text-texte-secondaire">
          <th className="w-[22%] py-2 pr-2">Nom</th>
          <th className="w-[19%] py-2 pr-2">Ville</th>
          <th className="w-[16%] py-2 pr-2">Peut accueillir</th>
          <th className="py-2 pr-2">À savoir</th>
          <th className="w-38 py-2 @2xl/card-content:w-44">Chez elle</th>
        </tr>
      </thead>

      <tbody>
        {fosterFamilies.map((fosterFamily) => (
          <tr
            key={fosterFamily.id}
            className="relative border-b border-bordure-ligne align-top last:border-b-0 hover:bg-charte-creme"
          >
            <td className="py-2 pr-2">
              <span className="grid grid-cols-auto-fr items-start gap-1">
                <FosterFamilyAvatar fosterFamily={fosterFamily} size="sm" />

                <BaseLink
                  to={Routes.fosterFamilies.id(fosterFamily.id).toString()}
                  listSearch={listSearch}
                  className="rounded-1 text-body-emphasis underline decoration-texte-lien underline-offset-4 before:absolute before:inset-0 focus-visible:focus-ring"
                >
                  {fosterFamily.displayName}
                </BaseLink>
              </span>
            </td>

            <td className="py-2 pr-2">{getShortLocation(fosterFamily)}</td>
            <td className="py-2 pr-2">{getSpeciesLabel(fosterFamily)}</td>
            <td className="py-2 pr-2">
              {capitalize(getDetails(fosterFamily).join(", "))}
            </td>

            <td className="py-2">
              <span className="flex flex-wrap items-start gap-1">
                <FosterAnimals fosterFamily={fosterFamily} />

                <span className="ml-auto flex flex-none">
                  <FosterFamilyVisibilityChips fosterFamily={fosterFamily} />
                </span>
              </span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function FosterFamilyRows({
  fosterFamilies,
  listSearch,
}: FosterFamilyListProps) {
  return (
    <ul className="flex flex-col @xl/card-content:hidden">
      {fosterFamilies.map((fosterFamily) => (
        <li
          key={fosterFamily.id}
          className="flex border-t border-bordure-ligne first:border-t-0"
        >
          <BaseLink
            to={Routes.fosterFamilies.id(fosterFamily.id).toString()}
            listSearch={listSearch}
            className="grid w-full grid-cols-auto-fr items-start gap-1 rounded-1 py-2 hover:bg-charte-creme focus-visible:z-10 focus-visible:focus-ring"
          >
            <FosterFamilyAvatar fosterFamily={fosterFamily} size="sm" />

            <span className="flex min-w-0 flex-col">
              <span className="flex items-start gap-1">
                <span className="flex-1 text-body-emphasis">
                  {fosterFamily.displayName}
                </span>

                <FosterFamilyVisibilityChips fosterFamily={fosterFamily} />
              </span>

              <span className="flex flex-wrap items-end justify-end gap-x-2">
                <span className="flex min-w-34 flex-1 flex-col text-caption-default text-texte-secondaire">
                  <span>{getShortLocation(fosterFamily)}</span>
                  <span>
                    {capitalize(
                      [
                        getSpeciesLabel(fosterFamily),
                        ...getDetails(fosterFamily),
                      ]
                        .filter((label) => label !== "")
                        .join(", "),
                    )}
                  </span>
                </span>

                <FosterAnimals fosterFamily={fosterFamily} />
              </span>
            </span>
          </BaseLink>
        </li>
      ))}
    </ul>
  )
}

function FosterAnimals({
  fosterFamily,
}: {
  fosterFamily: FosterFamilyListItem
}) {
  const count = fosterFamily._count.fosterAnimals

  return (
    <span className="flex flex-none items-center gap-0.5">
      {fosterFamily.fosterAnimals.map((animal) => (
        <AnimalAvatar key={animal.id} size="base" animal={animal} />
      ))}

      <span className="whitespace-nowrap">
        {count > 1 ? `${count} accueillis` : `${count} accueilli`}
      </span>
    </span>
  )
}

function getSpeciesLabel({
  speciesToHost,
}: Pick<FosterFamilyListItem, "speciesToHost">) {
  return SORTED_SPECIES.filter((species) => speciesToHost.includes(species))
    .map((species, index) => {
      const label = SPECIES_PLURAL_TRANSLATION[species]

      // Acronyms keep their case.
      return index === 0 || label === label.toUpperCase()
        ? label
        : label.toLowerCase()
    })
    .join(", ")
}

function getDetails(
  fosterFamily: Pick<
    FosterFamilyListItem,
    "availability" | "availabilityExpirationDate" | "emergencies"
  >,
) {
  const details: string[] = []

  if (fosterFamily.emergencies) {
    details.push("urgence possible")
  }

  if (fosterFamily.availabilityExpirationDate != null) {
    const date = DateTime.fromISO(fosterFamily.availabilityExpirationDate)
    const label = `jusqu’au ${date.toLocaleString({
      day: "numeric",
      month: "long",
      year: date.hasSame(DateTime.now(), "year") ? undefined : "numeric",
    })}`

    details.push(
      fosterFamily.availability === FosterFamilyAvailability.UNAVAILABLE
        ? `indisponible ${label}`
        : label,
    )
  }

  return details
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1)
}
