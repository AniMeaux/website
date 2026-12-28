import { cn } from "@animeaux/core"
import { Primitive } from "@animeaux/react-primitives"
import { forwardRef } from "react"
import type { Merge } from "type-fest"

export type AvatarSize = "sm" | "base" | "md" | "lg"

export type AvatarColor =
  | "blue"
  | "blue-light"
  | "gray"
  | "gray-light"
  | "green"
  | "green-light"
  | "red"
  | "red-light"
  | "yellow"
  | "yellow-light"

export const Avatar = forwardRef<
  React.ComponentRef<typeof Primitive.span>,
  Merge<
    React.ComponentPropsWithoutRef<typeof Primitive.span>,
    {
      color?: AvatarColor
      isRound?: boolean
      size: AvatarSize
    }
  >
>(function Avatar({ color, isRound = false, size, className, ...props }, ref) {
  return (
    <Primitive.span
      {...props}
      ref={ref}
      className={cn(
        "inline-flex items-center justify-center leading-none font-semibold",
        CLASS_NAME_BY_SIZE[size],
        isRound ? "rounded-full" : RADIUS_CLASS_NAME_BY_SIZE[size],
        color != null ? CLASS_NAME_BY_COLOR[color] : undefined,
        className,
      )}
    />
  )
})

const CLASS_NAME_BY_SIZE: Record<AvatarSize, string> = {
  sm: cn("size-5 icon-3.5"),
  base: cn("size-8 icon-4.5"),
  md: cn("size-10 icon-7"),
  lg: cn("size-20 icon-14"),
}

const RADIUS_CLASS_NAME_BY_SIZE: Record<AvatarSize, string> = {
  sm: cn("rounded-2"),
  base: cn("rounded-2"),
  md: cn("rounded-2"),
  lg: cn("rounded-3"),
}

const CLASS_NAME_BY_COLOR: Record<AvatarColor, string> = {
  blue: cn("bg-graphique-bleu text-fond-blanc"),
  "blue-light": cn("bg-doux-bleu text-texte-lien"),
  gray: cn("bg-charte-marine text-fond-blanc"),
  "gray-light": cn("bg-charte-creme text-charte-marine"),
  green: cn("bg-texte-succes text-fond-blanc"),
  "green-light": cn("bg-doux-vert text-texte-succes"),
  red: cn("bg-texte-danger text-fond-blanc"),
  "red-light": cn("bg-doux-rouge text-texte-danger"),
  yellow: cn("bg-charte-jaune text-charte-marine"),
  "yellow-light": cn("bg-doux-jaune text-texte-alerte"),
}
