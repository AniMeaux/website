import { cn, getShortLocation } from "@animeaux/core"
import type { Animal, FosterFamily } from "@animeaux/prisma"
import { FosterFamilyAvailability } from "@animeaux/prisma"
import type { SerializeFrom } from "@remix-run/node"
import { DateTime } from "luxon"

import { AnimalAvatar } from "#i/animals/avatar.js"
import {
  SORTED_SPECIES,
  SPECIES_ICON,
  SPECIES_PLURAL_TRANSLATION,
} from "#i/animals/species.js"
import { BaseLink } from "#i/core/base-link.js"
import { Routes } from "#i/core/navigation.js"
import { formatAbsence } from "#i/foster-families/absences/absence.js"
import { FosterFamilyAbsenceChip } from "#i/foster-families/absences/chip.js"
import { FosterFamilyVisibilityChips } from "#i/foster-families/availability.js"
import { FosterFamilyAvatar } from "#i/foster-families/avatar.js"
import { Icon } from "#i/generated/icon.js"

type FosterFamilyListItem = React.ComponentProps<
  typeof FosterFamilyAbsenceChip
> &
  SerializeFrom<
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
    // Fixed so columns don't move from one page to another.
    <table className="hidden w-full table-fixed text-left @xl/card-content:table">
      <thead>
        <tr className="border-b border-bordure-ligne text-caption-emphasis text-texte-secondaire">
          <th className="w-[25%] py-2 pr-2">Nom</th>
          <th className="py-2 pr-2">Ville</th>
          <th className="w-28 py-2 pr-2">Accueille</th>
          <th className="w-[18%] py-2 pr-2">À savoir</th>
          <th className="w-29 py-2">Chez elle</th>
        </tr>
      </thead>

      <tbody>
        {fosterFamilies.map((fosterFamily) => (
          <tr
            key={fosterFamily.id}
            className="relative h-12 border-b border-bordure-ligne inherit-bg-fond-blanc last:border-b-0 hover:bg-charte-creme hover:inherit-bg-charte-creme"
          >
            <td className="py-1 pr-2">
              <span className="grid grid-cols-auto-fr items-center gap-1">
                <FosterFamilyAvatar fosterFamily={fosterFamily} size="sm" />

                <BaseLink
                  to={Routes.fosterFamilies.id(fosterFamily.id).toString()}
                  listSearch={listSearch}
                  className="rounded-1 text-body-emphasis wrap-break-word underline decoration-texte-lien underline-offset-4 before:absolute before:inset-0 focus-visible:focus-ring"
                >
                  {fosterFamily.displayName}
                </BaseLink>
              </span>
            </td>

            <td className="py-1 pr-2 wrap-break-word">
              {getShortLocation(fosterFamily)}
            </td>

            <td className="py-1 pr-2">
              <SpeciesToHost fosterFamily={fosterFamily} />
            </td>

            <td className="py-1 pr-2 wrap-break-word">
              <FosterFamilyAbsenceChip absence={fosterFamily.absence} />
              {getDetails(fosterFamily).map((detail) => (
                <span key={detail} className="block">
                  {detail}
                </span>
              ))}
            </td>

            <td className="py-1">
              <span className="flex items-center gap-1">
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
            className="grid w-full grid-cols-auto-fr items-start gap-1 rounded-1 py-2 inherit-bg-fond-blanc hover:bg-charte-creme hover:inherit-bg-charte-creme focus-visible:z-10 focus-visible:focus-ring"
          >
            <FosterFamilyAvatar fosterFamily={fosterFamily} size="sm" />

            <span className="flex min-w-0 flex-col">
              <span className="flex items-start gap-1">
                <span className="flex-1 text-body-emphasis">
                  {fosterFamily.displayName}
                </span>

                <FosterFamilyVisibilityChips fosterFamily={fosterFamily} />
              </span>

              <span className="flex items-end gap-2">
                <span className="flex min-w-0 flex-1 flex-col text-caption-default text-texte-secondaire">
                  <span className="flex flex-wrap items-center gap-x-2">
                    {getShortLocation(fosterFamily)}
                    <SpeciesToHost fosterFamily={fosterFamily} />
                    <FosterFamilyAbsenceChip absence={fosterFamily.absence} />
                  </span>

                  <span>{getDetails(fosterFamily).join(" • ")}</span>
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

function SpeciesToHost({
  fosterFamily,
}: {
  fosterFamily: Pick<FosterFamilyListItem, "speciesToHost">
}) {
  return (
    <span className="flex flex-none gap-0.5 icon-4.5">
      {SORTED_SPECIES.filter((species) =>
        fosterFamily.speciesToHost.includes(species),
      ).map((species) => (
        <span
          key={species}
          role="img"
          aria-label={SPECIES_PLURAL_TRANSLATION[species]}
          title={SPECIES_PLURAL_TRANSLATION[species]}
          className="flex"
        >
          <Icon href={SPECIES_ICON[species]} />
        </span>
      ))}
    </span>
  )
}

function FosterAnimals({
  fosterFamily,
}: {
  fosterFamily: Pick<FosterFamilyListItem, "_count" | "fosterAnimals">
}) {
  const restCount =
    fosterFamily._count.fosterAnimals - fosterFamily.fosterAnimals.length

  return (
    <span className="flex flex-none items-center">
      {fosterFamily.fosterAnimals.map((animal) => (
        <AnimalAvatar
          key={animal.id}
          size="base"
          animal={animal}
          className={cn("-ml-1 flex-none ring-2 ring-inherit-bg first:ml-0")}
        />
      ))}

      {restCount > 0 ? (
        <span className="ml-0.5 text-body-emphasis">+{restCount}</span>
      ) : null}
    </span>
  )
}

const AVAILABILITY_SHORT_TRANSLATION: Record<FosterFamilyAvailability, string> =
  {
    [FosterFamilyAvailability.AVAILABLE]: "Dispo.",
    [FosterFamilyAvailability.EXCLUSIVE]: "Exclusive",
    [FosterFamilyAvailability.UNAVAILABLE]: "Indispo.",
    [FosterFamilyAvailability.UNKNOWN]: "Inconnue",
  }

function getDetails(
  fosterFamily: Pick<
    FosterFamilyListItem,
    "absence" | "availability" | "availabilityExpirationDate" | "emergencies"
  >,
) {
  const details: string[] = []

  if (fosterFamily.absence != null && !fosterFamily.absence.isCurrent) {
    details.push(
      `Absente ${formatAbsence(fosterFamily.absence, { day: "numeric", month: "short" })}`,
    )
  }

  if (fosterFamily.availabilityExpirationDate != null) {
    details.push(
      `${AVAILABILITY_SHORT_TRANSLATION[fosterFamily.availability]} jusqu’au ${formatDate(fosterFamily.availabilityExpirationDate)}`,
    )
  }

  if (fosterFamily.emergencies) {
    details.push("Urgence possible")
  }

  return details
}

/** The year is only displayed when the day and the month are ambiguous. */
function formatDate(isoDate: string) {
  const date = DateTime.fromISO(isoDate)

  return date.toLocaleString({
    day: "numeric",
    month: "short",
    year: date < DateTime.now().plus({ months: 11 }) ? undefined : "numeric",
  })
}
