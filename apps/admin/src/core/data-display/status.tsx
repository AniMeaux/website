import { cn } from "@animeaux/core"

export type StatusColor =
  | "blue"
  | "blue-light"
  | "green"
  | "grey"
  | "navy"
  | "red"
  | "violet"
  | "yellow"

export function StatusDot({ color }: { color: StatusColor }) {
  return (
    <span
      aria-hidden
      className={cn("size-2 flex-none rounded-full", COLOR_CLASS_NAME[color])}
    />
  )
}

const COLOR_CLASS_NAME: Record<StatusColor, string> = {
  blue: cn("bg-charte-bleu"),
  "blue-light": cn("bg-statut-bleu-clair"),
  green: cn("bg-statut-vert"),
  grey: cn("bg-statut-gris"),
  navy: cn("bg-charte-marine"),
  red: cn("bg-statut-rouge"),
  violet: cn("bg-statut-violet"),
  yellow: cn("bg-charte-jaune"),
}
