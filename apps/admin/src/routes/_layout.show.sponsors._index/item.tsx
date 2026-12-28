import { ImageUrl } from "@animeaux/core"
import type { SerializeFrom } from "@remix-run/node"

import { BaseLink } from "#i/core/base-link.js"
import { DynamicImage } from "#i/core/data-display/image.js"
import { Routes } from "#i/core/navigation.js"
import { SponsorshipCategory } from "#i/show/sponsors/category.js"
import { Visibility, VisibilityIcon } from "#i/show/visibility.js"

import type { loader } from "./route.js"

export function SponsorItem({
  sponsor,
}: {
  sponsor: SerializeFrom<typeof loader>["sponsors"][number]
}) {
  return (
    <BaseLink
      to={Routes.show.sponsors.id(sponsor.id).toString()}
      className="col-span-full grid min-h-10 grid-cols-subgrid items-center border-t border-bordure-ligne px-1 py-2 first:border-t-0 hover:bg-charte-creme focus-visible:z-10 focus-visible:focus-ring md:px-3"
    >
      <DynamicImage
        imageId={ImageUrl.parse(sponsor.logoPath).id}
        alt={sponsor.name}
        sizeMapping={{ default: "60px" }}
        fallbackSize="128"
        background="none"
        className="h-10 rounded-2 border border-bordure-ligne bg-fond-blanc"
      />

      <div className="grid grid-cols-1">
        <span className="text-body-emphasis">{sponsor.name}</span>

        <span className="@lg/card-content:hidden">
          {SponsorshipCategory.translation[sponsor.category]}
        </span>
      </div>

      <span className="hidden @lg/card-content:inline">
        {SponsorshipCategory.translation[sponsor.category]}
      </span>

      <VisibilityIcon
        visibility={Visibility.fromBoolean(sponsor.isVisible)}
        className="icon-5"
      />
    </BaseLink>
  )
}
