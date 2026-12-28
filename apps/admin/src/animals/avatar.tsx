import { cn } from "@animeaux/core"
import type { Animal } from "@animeaux/prisma"
import type { Except } from "type-fest"

import type { AvatarSize } from "#i/core/data-display/avatar.js"
import { Avatar } from "#i/core/data-display/avatar.js"
import type { DynamicImageProps } from "#i/core/data-display/image.js"
import { DynamicImage } from "#i/core/data-display/image.js"

export function AnimalAvatar({
  animal,
  size = "sm",
  className,
  ...props
}: Except<
  DynamicImageProps,
  "imageId" | "alt" | "fallbackSize" | "sizeMapping" | "aspectRatio"
> & {
  animal: Pick<Animal, "avatar" | "name">
  size?: AvatarSize
}) {
  return (
    <Avatar asChild size={size}>
      <DynamicImage
        {...props}
        // The avatar sets the font size of its icon, which is too big for the
        // alternative text displayed when the picture can't be loaded.
        className={cn("text-caption-default!", className)}
        imageId={animal.avatar}
        alt={animal.name}
        fallbackSize="256"
        sizeMapping={{ default: SIZE_VALUE[size] }}
        aspectRatio="1:1"
      />
    </Avatar>
  )
}

const SIZE_VALUE: Record<AvatarSize, string> = {
  sm: "20px",
  base: "32px",
  md: "40px",
  lg: "80px",
}
