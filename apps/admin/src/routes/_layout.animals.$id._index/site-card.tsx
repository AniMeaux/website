import { ADOPTABLE_ANIMAL_STATUS } from "@animeaux/core"
import { Status } from "@animeaux/prisma"
import { useFetcher, useLoaderData } from "@remix-run/react"
import { useId } from "react"

import { STATUS_TRANSLATION } from "#i/animals/status.js"
import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { InlineHelper } from "#i/core/data-display/helper.js"
import { ItemList, SimpleItem } from "#i/core/data-display/item.js"
import { Form } from "#i/core/form-elements/form.js"
import { Switch } from "#i/core/form-elements/switch.js"
import { Card } from "#i/core/layout/card.js"
import { Icon } from "#i/generated/icon.js"

import { ActionFormData, createActionFormData } from "./action-form-data.js"
import type { action, loader } from "./route.js"
import { getAnimalWebsiteUrl } from "./website-url.js"

export function SiteCard() {
  const { animal, canEdit } = useLoaderData<loader>()
  const isOnline = ADOPTABLE_ANIMAL_STATUS.includes(animal.status)

  return (
    <Card>
      <Card.Header>
        <Card.Title>Sur le site</Card.Title>

        {isOnline ? (
          <Action asChild variant="text">
            <BaseLink shouldOpenInNewTarget to={getAnimalWebsiteUrl(animal.id)}>
              Voir
            </BaseLink>
          </Action>
        ) : null}
      </Card.Header>

      <Card.Content>
        <ItemList>
          <SimpleItem
            icon={
              <Icon
                href={isOnline ? "icon-eye-solid" : "icon-eye-slash-solid"}
                className={isOnline ? "text-texte-succes" : undefined}
              />
            }
          >
            <strong className="text-body-emphasis">
              {isOnline ? "Fiche en ligne" : "Fiche hors ligne"}
            </strong>
            <br />
            {getReason(animal.status)}
          </SimpleItem>
        </ItemList>

        {isOnline && canEdit ? <PendingRequestField /> : null}

        {isOnline && !canEdit && animal.hasPendingRequest ? (
          <InlineHelper variant="info" icon="icon-handshake-solid">
            Demande en cours, une famille est en vue.
          </InlineHelper>
        ) : null}
      </Card.Content>
    </Card>
  )
}

function getReason(status: Status) {
  const label = `Son statut est « ${STATUS_TRANSLATION[status]} ».`

  if (ADOPTABLE_ANIMAL_STATUS.includes(status)) {
    return label
  }

  if (status === Status.ADOPTED || status === Status.FREE) {
    return `${label} Seuls son nom et sa photo restent visibles, parmi les animaux sauvés.`
  }

  return `${label} Seuls les animaux adoptables ou réservables sont en ligne.`
}

function PendingRequestField() {
  const { animal } = useLoaderData<loader>()
  const fetcher = useFetcher<action>()

  // The card is rendered twice, for small and large screens.
  const id = useId()
  const helperId = `${id}-helper`

  // Don't wait for the response to update the switch.
  const isChecked =
    fetcher.formData != null
      ? fetcher.formData.has(ActionFormData.keys.isEnabled)
      : animal.hasPendingRequest

  return (
    <Form.Field isInline>
      <div className="flex flex-col">
        <Form.Label htmlFor={id}>Demande en cours</Form.Label>

        <Form.HelperMessage id={helperId}>
          Une famille est en vue. La fiche reste en ligne.
        </Form.HelperMessage>
      </div>

      <Switch
        id={id}
        checked={isChecked}
        onChange={(event) =>
          fetcher.submit(
            createActionFormData("PENDING_REQUEST", {
              isEnabled: event.target.checked,
            }),
            { method: "POST" },
          )
        }
        aria-describedby={helperId}
      />
    </Form.Field>
  )
}
