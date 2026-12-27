import { ImageUrl, joinReactNodes } from "@animeaux/core"
import { useLoaderData } from "@remix-run/react"

import { Action, ProseInlineAction } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { DynamicImage } from "#i/core/data-display/image.js"
import { ItemList, SimpleItem } from "#i/core/data-display/item.js"
import { ARTICLE_COMPONENTS, Markdown } from "#i/core/data-display/markdown.js"
import { Card } from "#i/core/layout/card.js"
import { Routes } from "#i/core/navigation.js"
import { Icon } from "#i/generated/icon.js"
import { ActivityField } from "#i/show/exhibitors/activity-field/activity-field.js"
import { ActivityTarget } from "#i/show/exhibitors/activity-target/activity-target.js"
import { ExhibitorCategory } from "#i/show/exhibitors/category.js"
import { ExhibitorStatus } from "#i/show/exhibitors/status.js"
import { StatusHelper } from "#i/show/exhibitors/status-helper.js"
import { ExhibitorStatusIcon } from "#i/show/exhibitors/status-icon.js"

import type { loader } from "./loader.server.js"

export function CardProfile() {
  const { exhibitor } = useLoaderData<typeof loader>()

  return (
    <Card>
      <Card.Header>
        <Card.Title>Profil public</Card.Title>

        <Action variant="text" asChild>
          <BaseLink
            to={Routes.show.exhibitors
              .id(exhibitor.id)
              .edit.publicProfile.toString()}
          >
            Modifier
          </BaseLink>
        </Action>
      </Card.Header>

      <Card.Content>
        <PublicProfileStatusHelper />

        <DynamicImage
          imageId={ImageUrl.parse(exhibitor.logoPath).id}
          alt={exhibitor.name}
          sizeMapping={{ default: "160px", sm: "100vw", md: "33vw" }}
          fallbackSize="512"
          background="none"
          className="w-full rounded-4 border border-bordure-ligne"
        />

        <ItemList>
          <ItemActivityTargets />
          <ItemCategory />
          <ItemActivityFields />
          <ItemLinks />
        </ItemList>
      </Card.Content>
    </Card>
  )
}

function ItemActivityFields() {
  const { exhibitor } = useLoaderData<typeof loader>()

  return (
    <SimpleItem isLightIcon icon={<Icon href="icon-tags-light" />}>
      {exhibitor.activityFields
        .map((field) => ActivityField.translation[field])
        .join(", ")}
    </SimpleItem>
  )
}

function ItemActivityTargets() {
  const { exhibitor } = useLoaderData<typeof loader>()

  return (
    <SimpleItem isLightIcon icon={<Icon href="icon-bullseye-arrow-light" />}>
      {exhibitor.activityTargets
        .map((target) => ActivityTarget.translation[target])
        .join(", ")}
    </SimpleItem>
  )
}

function ItemCategory() {
  const { exhibitor } = useLoaderData<typeof loader>()

  return (
    <SimpleItem isLightIcon icon={<Icon href="icon-tag-light" />}>
      {ExhibitorCategory.translation[exhibitor.category]}
    </SimpleItem>
  )
}

function PublicProfileStatusHelper() {
  const { exhibitor } = useLoaderData<typeof loader>()

  return (
    <StatusHelper.Root>
      <StatusHelper.Header>
        <StatusHelper.Icon asChild>
          <ExhibitorStatusIcon status={exhibitor.publicProfileStatus} />
        </StatusHelper.Icon>

        <StatusHelper.Title>
          {ExhibitorStatus.translation[exhibitor.publicProfileStatus]}
        </StatusHelper.Title>
      </StatusHelper.Header>

      {exhibitor.publicProfileStatusMessage != null ? (
        <StatusHelper.Content>
          <Markdown components={ARTICLE_COMPONENTS}>
            {exhibitor.publicProfileStatusMessage}
          </Markdown>
        </StatusHelper.Content>
      ) : null}
    </StatusHelper.Root>
  )
}

function ItemLinks() {
  const { exhibitor } = useLoaderData<typeof loader>()

  return (
    <SimpleItem isLightIcon icon={<Icon href="icon-globe-light" />}>
      {joinReactNodes(
        exhibitor.links.map((link) => (
          <ProseInlineAction key={link} variant="subtle" asChild>
            <a href={link} target="_blank" rel="noreferrer">
              {link}
            </a>
          </ProseInlineAction>
        )),
        <br />,
      )}
    </SimpleItem>
  )
}
