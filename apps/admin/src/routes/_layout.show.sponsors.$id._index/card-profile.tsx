import { ImageUrl } from "@animeaux/core"
import { useLoaderData } from "@remix-run/react"

import { ProseInlineAction } from "#i/core/actions.js"
import { DynamicImage } from "#i/core/data-display/image.js"
import { ItemList, SimpleItem } from "#i/core/data-display/item.js"
import { Card } from "#i/core/layout/card.js"
import { Icon } from "#i/generated/icon.js"

import type { loader } from "./route.js"

export function CardProfile() {
  const { sponsor } = useLoaderData<typeof loader>()

  return (
    <Card>
      <Card.Header>
        <Card.Title>Profil</Card.Title>
      </Card.Header>

      <Card.Content>
        <div className="grid grid-cols-1 gap-2 md:grid-cols-2 md:gap-5">
          <DynamicImage
            imageId={ImageUrl.parse(sponsor.logoPath).id}
            alt={sponsor.name}
            sizeMapping={{ default: "160px", sm: "100vw", md: "33vw" }}
            fallbackSize="512"
            background="none"
            className="w-full rounded-4 border border-bordure-ligne"
          />

          <ItemList>
            <ItemUrl />
          </ItemList>
        </div>
      </Card.Content>
    </Card>
  )
}

function ItemUrl() {
  const { sponsor } = useLoaderData<typeof loader>()

  return (
    <SimpleItem isLightIcon icon={<Icon href="icon-globe-light" />}>
      <ProseInlineAction variant="subtle" asChild>
        <a href={sponsor.url} target="_blank" rel="noreferrer">
          {sponsor.url}
        </a>
      </ProseInlineAction>
    </SimpleItem>
  )
}
