import { cn } from "@animeaux/core"
import { cloneElement } from "react"

import type { AvatarColor } from "#i/core/data-display/avatar.js"
import { createCloudinaryUrl } from "#i/core/data-display/image.js"
import { Card } from "#i/core/layout/card.js"

export function AvatarCard({ children }: { children?: React.ReactNode }) {
  return <Card className="overflow-clip">{children}</Card>
}

AvatarCard.BackgroundImage = function AvatarCardBackgroundImage({
  imageId,
  imageAlt,
}: {
  imageId: string
  imageAlt: string
}) {
  return (
    <div className="relative z-0 flex h-15 md:h-25">
      <span className="absolute top-0 left-0 size-full backdrop-blur-3xl" />

      <img
        src={createCloudinaryUrl(CLIENT_ENV.CLOUDINARY_CLOUD_NAME, imageId, {
          size: "128",
          aspectRatio: "1:1",
        })}
        alt={imageAlt}
        className="size-full object-cover object-top"
      />
    </div>
  )
}

AvatarCard.BackgroundColor = function AvatarCardBackgroundColor({
  color,
}: {
  color: AvatarColor
}) {
  return (
    <div
      className={cn(
        "flex h-15 md:h-25",
        BACKGROUND_CLASS_NAME_BY_AVATAR_COLOR[color],
      )}
    />
  )
}

const BACKGROUND_CLASS_NAME_BY_AVATAR_COLOR: Record<AvatarColor, string> = {
  blue: cn("bg-doux-bleu-tres-clair"),
  gray: cn("bg-doux-gris"),
  green: cn("bg-doux-vert"),
  red: cn("bg-doux-rouge"),
  yellow: cn("bg-doux-jaune"),
}

AvatarCard.Content = function AvatarCardContent({
  children,
}: {
  children?: React.ReactNode
}) {
  return (
    <div className="z-0 flex items-center gap-4 px-4 pt-3 pb-4 md:gap-5 md:px-5 md:pt-4 md:pb-5">
      {children}
    </div>
  )
}

/** Items and actions displayed below the main content. */
AvatarCard.Details = function AvatarCardDetails({
  children,
}: {
  children?: React.ReactNode
}) {
  return (
    <div className="mx-4 flex flex-col gap-2 border-t border-bordure-ligne pt-2 pb-4 has-[>ul:only-child:empty]:hidden md:mx-5 lg:pb-2 lg:has-[>ul:empty]:hidden">
      {children}
    </div>
  )
}

AvatarCard.Avatar = function AvatarCardAvatar({
  children,
}: {
  children: React.ReactElement<{ className?: string }>
}) {
  return (
    <span className="flex h-11.25 flex-none items-end self-start">
      {cloneElement(children, {
        className: cn("ring-5 ring-fond-blanc", children.props.className),
      })}
    </span>
  )
}

AvatarCard.Lines = function AvatarCardLines({
  children,
}: {
  children?: React.ReactNode
}) {
  return <div className="flex min-w-0 flex-1 flex-col gap-1">{children}</div>
}

AvatarCard.FirstLine = function AvatarCardFirstLine({
  children,
}: {
  children: React.ReactElement<{ className?: string }>
}) {
  return cloneElement(children, {
    className: cn(
      "text-title-hero-small md:text-title-hero-large",
      children.props.className,
    ),
  })
}

AvatarCard.SecondLine = function AvatarCardSecondLine({
  children,
}: {
  children: React.ReactElement<{ className?: string }>
}) {
  return cloneElement(children, {
    className: cn(
      "text-body-emphasis text-texte-secondaire",
      children.props.className,
    ),
  })
}
