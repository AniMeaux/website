import { cn, ImageUrl } from "@animeaux/core"
import { Primitive } from "@animeaux/react-primitives"
import type { SerializeFrom } from "@remix-run/node"
import { forwardRef } from "react"

import { BaseLink } from "#i/core/base-link.js"
import { DynamicImage } from "#i/core/data-display/image.js"
import { Routes } from "#i/core/navigation.js"
import { Icon } from "#i/generated/icon.js"
import { SponsorshipCategory } from "#i/show/sponsors/category.js"
import { Visibility, VisibilityIcon } from "#i/show/visibility.js"

import type { loader } from "./loader.server.js"

export const Rows = forwardRef<
  React.ComponentRef<typeof Primitive.div>,
  React.ComponentPropsWithoutRef<typeof Primitive.div>
>(function List({ className, ...props }, ref) {
  return (
    <Primitive.div
      {...props}
      ref={ref}
      className={cn(
        "grid grid-cols-[auto_1fr_auto_auto] gap-x-2 md:gap-x-5 @lg/card-content:grid-cols-[auto_auto_1fr_auto_auto]",
        className,
      )}
    />
  )
})

export function Row({
  exhibitor,
}: {
  exhibitor: SerializeFrom<typeof loader>["exhibitors"][number]
}) {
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
        <span className="text-body-emphasis">{exhibitor.name}</span>

        {exhibitor.sponsorship != null ? (
          <span className="@lg/card-content:hidden">
            {SponsorshipCategory.translation[exhibitor.sponsorship.category]}
          </span>
        ) : null}
      </div>

      <span className="hidden @lg/card-content:inline">
        {exhibitor.sponsorship != null
          ? SponsorshipCategory.translation[exhibitor.sponsorship.category]
          : null}
      </span>

      <span className="grid grid-flow-col justify-end gap-1">
        {exhibitor.isOrganizersFavorite ? (
          <span title="Lauréat Coup de cœur" className="icon-5">
            <Icon href="icon-heart-light" />
          </span>
        ) : null}

        {exhibitor.isRisingStar ? (
          <span title="Lauréat Espoir" className="icon-5">
            <Icon href="icon-seedling-light" />
          </span>
        ) : null}
      </span>

      <VisibilityIcon
        visibility={Visibility.fromBoolean(exhibitor.isVisible)}
        className="icon-5"
      />
    </BaseLink>
  )
}
