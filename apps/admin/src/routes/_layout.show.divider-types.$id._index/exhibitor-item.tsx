import { ImageUrl } from "@animeaux/core"
import type { SerializeFrom } from "@remix-run/node"

import { BaseLink } from "#i/core/base-link.js"
import { DynamicImage } from "#i/core/data-display/image.js"
import { Routes } from "#i/core/navigation.js"
import { Visibility, VisibilityIcon } from "#i/show/visibility.js"

import type { loader } from "./loader.server.js"

type Exhibitor = SerializeFrom<typeof loader>["exhibitors"][number]

export function ExhibitorItem({ exhibitor }: { exhibitor: Exhibitor }) {
  const dividerCountContent = `${exhibitor.dividerCount} cloison${exhibitor.dividerCount > 1 ? "s" : ""}`

  return (
    <BaseLink
      to={Routes.show.exhibitors.id(exhibitor.id).toString()}
      className="col-span-full grid min-h-10 grid-cols-subgrid items-center border-t border-bordure-ligne px-1 py-2 first:border-t-0 hover:bg-charte-creme focus-visible:z-10 focus-visible:focus-ring md:px-3"
    >
      <DynamicImage
        imageId={ImageUrl.parse(exhibitor.logoPath).id}
        alt={exhibitor.name}
        sizeMapping={{ default: "60px" }}
        fallbackSize="128"
        background="none"
        className="h-10 rounded-2 border border-bordure-ligne bg-fond-blanc"
      />

      <div className="grid grid-cols-1">
        <p className="text-body-emphasis">{exhibitor.name}</p>

        <p className="@md:hidden">{dividerCountContent}</p>
      </div>

      <p className="hidden @md:block">{dividerCountContent}</p>

      <VisibilityIcon
        visibility={Visibility.fromBoolean(exhibitor.isVisible)}
        className="icon-5"
      />
    </BaseLink>
  )
}
