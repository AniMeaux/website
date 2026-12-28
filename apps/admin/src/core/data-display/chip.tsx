import { cn } from "@animeaux/core"

import type { IconName } from "#i/generated/icon.js"
import { Icon } from "#i/generated/icon.js"

export type ChipVariant = "primary" | "secondary"

export type ChipColor =
  | "black"
  | "blue"
  | "blue-light"
  | "green"
  | "grey"
  | "orange"
  | "red"
  | "yellow"

export function Chip({
  variant,
  color,
  icon,
  title,
  children,
  className,
}: {
  variant: ChipVariant
  color: ChipColor
  icon?: IconName
  title?: string
  children?: React.ReactNode
  className?: string
}) {
  return (
    <span
      title={title}
      className={cn(
        className,
        "inline-flex h-5.5 items-center justify-center gap-1 rounded-2 px-1 text-caption-emphasis whitespace-nowrap",
        COLOR_CLASS_NAME[variant][color],
      )}
    >
      {icon != null ? <Icon href={icon} className="icon-3.5" /> : null}
      {children}
    </span>
  )
}

const COLOR_CLASS_NAME: Record<ChipVariant, Record<ChipColor, string>> = {
  primary: {
    black: cn("bg-charte-marine text-fond-blanc"),
    blue: cn("bg-graphique-bleu text-fond-blanc"),
    "blue-light": cn("bg-statut-bleu-clair text-charte-marine"),
    green: cn("bg-texte-succes text-fond-blanc"),
    grey: cn("bg-texte-secondaire text-fond-blanc"),
    orange: cn("bg-texte-alerte text-fond-blanc"),
    red: cn("bg-texte-danger text-fond-blanc"),
    yellow: cn("bg-charte-jaune text-charte-marine"),
  },

  secondary: {
    black: cn("bg-doux-gris text-charte-marine"),
    blue: cn("bg-doux-bleu text-texte-lien"),
    "blue-light": cn("bg-doux-bleu-tres-clair text-texte-lien"),
    green: cn("bg-doux-vert text-texte-succes"),
    grey: cn("bg-doux-gris text-texte-secondaire"),
    orange: cn("bg-doux-jaune text-texte-alerte"),
    red: cn("bg-doux-rouge text-texte-danger"),
    yellow: cn("bg-doux-jaune text-charte-marine"),
  },
}
