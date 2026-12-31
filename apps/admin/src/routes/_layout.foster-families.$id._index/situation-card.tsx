import { FosterFamilyAvailability } from "@animeaux/prisma"
import { useLoaderData } from "@remix-run/react"
import { DateTime } from "luxon"

import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { ItemList, SimpleItem } from "#i/core/data-display/item.js"
import { Card } from "#i/core/layout/card.js"
import { Routes } from "#i/core/navigation.js"
import { formatAbsence } from "#i/foster-families/absences/absence.js"
import {
  AVAILABILITY_TRANSLATION,
  AvailabilityIcon,
} from "#i/foster-families/availability.js"
import { PRE_VISIT_TYPE_TRANSLATION } from "#i/foster-families/pre-visit.js"
import { Icon } from "#i/generated/icon.js"

import type { loader } from "./route.js"

export function SituationCard() {
  const { fosterFamily } = useLoaderData<typeof loader>()
  const preVisitAuthor =
    fosterFamily.preVisitUser?.displayName ?? fosterFamily.preVisitExternalName

  return (
    <Card>
      <Card.Header>
        <Card.Title>Situation</Card.Title>

        <Action asChild variant="text">
          <BaseLink
            to={Routes.fosterFamilies.id(fosterFamily.id).edit.toString()}
          >
            Modifier
          </BaseLink>
        </Action>
      </Card.Header>

      <Card.Content>
        <ItemList>
          <SimpleItem
            icon={<AvailabilityIcon availability={fosterFamily.availability} />}
          >
            {fosterFamily.availability === FosterFamilyAvailability.UNKNOWN ? (
              <>
                Disponibilité{" "}
                <strong className="text-body-emphasis">
                  {AVAILABILITY_TRANSLATION[fosterFamily.availability]}
                </strong>
              </>
            ) : (
              <>
                Est{" "}
                <strong className="text-body-emphasis">
                  {AVAILABILITY_TRANSLATION[fosterFamily.availability]}
                </strong>
                {fosterFamily.availabilityExpirationDate != null ? (
                  <>
                    {" "}
                    jusqu’au{" "}
                    <strong className="text-body-emphasis">
                      {DateTime.fromISO(
                        fosterFamily.availabilityExpirationDate,
                      ).toLocaleString(DateTime.DATE_FULL)}
                    </strong>
                  </>
                ) : null}
              </>
            )}
          </SimpleItem>

          {fosterFamily.exclusivity != null &&
          fosterFamily.availability !== FosterFamilyAvailability.EXCLUSIVE ? (
            <SimpleItem
              icon={
                <AvailabilityIcon
                  availability={FosterFamilyAvailability.EXCLUSIVE}
                />
              }
            >
              Est{" "}
              <strong className="text-body-emphasis">
                {AVAILABILITY_TRANSLATION[FosterFamilyAvailability.EXCLUSIVE]}
              </strong>{" "}
              en dehors de ses absences
            </SimpleItem>
          ) : null}

          {fosterFamily.exclusivity?.reason != null ? (
            <SimpleItem icon={<Icon href="icon-comment-solid" />}>
              Raison de l’exclusivité :{" "}
              <strong className="text-body-emphasis">
                {fosterFamily.exclusivity.reason}
              </strong>
            </SimpleItem>
          ) : null}

          {fosterFamily.absences.map((absence) => (
            <SimpleItem
              key={absence.id}
              icon={<Icon href="icon-calendar-days-solid" />}
            >
              Absente{" "}
              <strong className="text-body-emphasis">
                {formatAbsence(absence)}
              </strong>
            </SimpleItem>
          ))}

          {preVisitAuthor != null || fosterFamily.preVisitDate != null ? (
            <SimpleItem icon={<Icon href="icon-badge-check-solid" />}>
              Pré-visite faite
              {fosterFamily.preVisitDate != null ? (
                <>
                  {" "}
                  le{" "}
                  <strong className="text-body-emphasis">
                    {DateTime.fromISO(fosterFamily.preVisitDate).toLocaleString(
                      DateTime.DATE_FULL,
                    )}
                  </strong>
                </>
              ) : null}
              {preVisitAuthor != null ? (
                <>
                  {" "}
                  par{" "}
                  <strong className="text-body-emphasis">
                    {preVisitAuthor}
                  </strong>
                </>
              ) : null}
              {fosterFamily.preVisitType != null
                ? ` (${PRE_VISIT_TYPE_TRANSLATION[
                    fosterFamily.preVisitType
                  ].toLowerCase()})`
                : null}
            </SimpleItem>
          ) : null}
        </ItemList>

        <Action asChild variant="secondary">
          <BaseLink
            to={Routes.fosterFamilies
              .id(fosterFamily.id)
              .availability.toString()}
          >
            Disponibilité et absences
          </BaseLink>
        </Action>
      </Card.Content>
    </Card>
  )
}
