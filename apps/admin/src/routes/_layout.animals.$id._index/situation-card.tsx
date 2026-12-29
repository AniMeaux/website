import { AdoptionOption, Gender, Status } from "@animeaux/prisma"
import { useLoaderData } from "@remix-run/react"
import { DateTime } from "luxon"

import { ADOPTION_OPTION_TRANSLATION } from "#i/animals/adoption.js"
import { PICK_UP_REASON_TRANSLATION } from "#i/animals/pick-up.js"
import { STATUS_TRANSLATION, StatusIcon } from "#i/animals/status.js"
import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { ItemList, SimpleItem } from "#i/core/data-display/item.js"
import { Card } from "#i/core/layout/card.js"
import { Routes } from "#i/core/navigation.js"
import { Icon } from "#i/generated/icon.js"

import type { loader } from "./route.js"

export function SituationCard() {
  const { canEdit, animal } = useLoaderData<loader>()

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
        <ItemList>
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
