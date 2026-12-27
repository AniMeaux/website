import { joinReactNodes } from "@animeaux/core"
import {
  FosterFamilyAvailability,
  FosterFamilyGarden,
  FosterFamilyHousing,
} from "@animeaux/prisma"
import { useLoaderData } from "@remix-run/react"
import { DateTime } from "luxon"

import { SPECIES_TRANSLATION } from "#i/animals/species.js"
import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { ItemList, SimpleItem } from "#i/core/data-display/item.js"
import {
  HIGHLIGHT_COMPONENTS,
  Markdown,
} from "#i/core/data-display/markdown.js"
import { Card } from "#i/core/layout/card.js"
import { Routes } from "#i/core/navigation.js"
import {
  AVAILABILITY_TRANSLATION,
  AvailabilityIcon,
} from "#i/foster-families/availability.js"
import { ICON_BY_HOUSING } from "#i/foster-families/housing.js"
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

          <SimpleItem icon={<Icon href="icon-hand-holding-heart-solid" />}>
            Peut accueillir :{" "}
            {fosterFamily.speciesToHost.length === 0 ? (
              <strong className="text-body-emphasis">Inconnu</strong>
            ) : (
              joinReactNodes(
                fosterFamily.speciesToHost.map((species) => (
                  <strong key={species} className="text-body-emphasis">
                    {SPECIES_TRANSLATION[species]}
                  </strong>
                )),
                ", ",
              )
            )}
          </SimpleItem>

          <SimpleItem icon={<Icon href="icon-house-chimney-paw-solid" />}>
            {fosterFamily.speciesAlreadyPresent.length === 0 ? (
              "Aucun animal déjà présents"
            ) : (
              <>
                Sont déjà présents :{" "}
                {joinReactNodes(
                  fosterFamily.speciesAlreadyPresent.map((species) => (
                    <strong key={species} className="text-body-emphasis">
                      {SPECIES_TRANSLATION[species]}
                    </strong>
                  )),
                  ", ",
                )}
              </>
            )}
          </SimpleItem>

          <SimpleItem icon={ICON_BY_HOUSING[fosterFamily.housing]}>
            <Markdown components={HIGHLIGHT_COMPONENTS}>
              {[
                TEXT_BY_HOUSING[fosterFamily.housing],
                TEXT_BY_GARDEN[fosterFamily.garden],
              ].join("")}
            </Markdown>
          </SimpleItem>

          <SimpleItem
            icon={
              <Icon
                href={
                  fosterFamily.emergencies
                    ? "icon-siren-on-solid"
                    : "icon-siren-on-slash-solid"
                }
              />
            }
          >
            <Markdown components={HIGHLIGHT_COMPONENTS}>
              {fosterFamily.emergencies
                ? "Accueil court terme et urgence : **Oui**"
                : "Accueil court terme et urgence : **Non**"}
            </Markdown>
          </SimpleItem>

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
      </Card.Content>
    </Card>
  )
}

const TEXT_BY_HOUSING: Record<FosterFamilyHousing, string> = {
  [FosterFamilyHousing.FLAT]: "Vit en **appartement**",
  [FosterFamilyHousing.HOUSE]: "Vit en **maison**",
  [FosterFamilyHousing.OTHER]: "**Autre** type de logement",
  [FosterFamilyHousing.UNKNOWN]: "Type de logement **inconnu**",
}

const TEXT_BY_GARDEN: Record<FosterFamilyGarden, string> = {
  [FosterFamilyGarden.NO]: ", sans **jardin**",
  [FosterFamilyGarden.UNKNOWN]: "",
  [FosterFamilyGarden.YES]: ", avec **jardin**",
}
