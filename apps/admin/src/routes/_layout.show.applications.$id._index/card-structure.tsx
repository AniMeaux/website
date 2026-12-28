import { getCompleteLocation, ImageUrl } from "@animeaux/core"
import { useLoaderData } from "@remix-run/react"

import { ProseInlineAction } from "#i/core/actions.js"
import { DynamicImage } from "#i/core/data-display/image.js"
import { ItemList, SimpleItem } from "#i/core/data-display/item.js"
import { Markdown, SENTENCE_COMPONENTS } from "#i/core/data-display/markdown.js"
import { Card } from "#i/core/layout/card.js"
import { Icon } from "#i/generated/icon.js"
import { ActivityField } from "#i/show/exhibitors/activity-field/activity-field.js"
import { ActivityTarget } from "#i/show/exhibitors/activity-target/activity-target.js"
import { LegalStatus } from "#i/show/exhibitors/applications/legal-status.js"

import type { loader } from "./loader.server.js"

export function CardStructure() {
  const { application } = useLoaderData<typeof loader>()

  return (
    <Card>
      <Card.Header>
        <Card.Title>Structure</Card.Title>
      </Card.Header>

      <Card.Content>
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2 md:gap-5">
          <DynamicImage
            imageId={ImageUrl.parse(application.structureLogoPath).id}
            alt={application.structureName}
            sizeMapping={{ default: "160px", sm: "100vw", md: "33vw" }}
            fallbackSize="512"
            background="none"
            className="w-full rounded-4 border border-bordure-ligne"
          />

          <ItemList>
            <SimpleItem
              isLightIcon
              icon={<Icon href="icon-house-building-light" />}
            >
              {application.structureName}
            </SimpleItem>

            <SimpleItem
              isLightIcon
              icon={<Icon href="icon-location-dot-light" />}
            >
              <Markdown components={SENTENCE_COMPONENTS}>
                {getCompleteLocation({
                  address: application.structureAddress,
                  zipCode: application.structureZipCode,
                  city: application.structureCity,
                  country: application.structureCountry,
                })}
              </Markdown>
            </SimpleItem>

            <SimpleItem
              isLightIcon
              icon={<Icon href="icon-fingerprint-light" />}
            >
              {LegalStatus.getVisibleValue({
                legalStatus: application.structureLegalStatus,
                legalStatusOther: application.structureLegalStatusOther,
              })}{" "}
              • {application.structureSiret}
            </SimpleItem>

            <SimpleItem isLightIcon icon={<Icon href="icon-globe-light" />}>
              <ProseInlineAction variant="subtle" asChild>
                <a
                  href={application.structureUrl}
                  target="_blank"
                  rel="noreferrer"
                >
                  {application.structureUrl}
                </a>
              </ProseInlineAction>
            </SimpleItem>

            <SimpleItem
              isLightIcon
              icon={<Icon href="icon-bullseye-arrow-light" />}
            >
              {application.structureActivityTargets
                .map((target) => ActivityTarget.translation[target])
                .join(", ")}
            </SimpleItem>

            <SimpleItem isLightIcon icon={<Icon href="icon-tags-light" />}>
              {application.structureActivityFields
                .map((field) => ActivityField.translation[field])
                .join(", ")}
            </SimpleItem>
          </ItemList>
        </div>
      </Card.Content>
    </Card>
  )
}
