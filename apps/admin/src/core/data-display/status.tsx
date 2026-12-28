import { cn } from "@animeaux/core"

export type StatusColor =
  | "blue"
  | "blue-light"
  | "green"
  | "grey"
  | "navy"
  | "orange"
  | "red"
  | "violet"

export function Status({
  color,
  children,
  className,
}: {
  color: StatusColor
  children: React.ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        "inline-grid grid-cols-auto-fr items-start gap-2 text-caption-default text-charte-marine",
        className,
      )}
    >
      <span className="flex h-5.5 items-center">
        <StatusDot color={color} />
      </span>

      {children}
    </span>
  )
}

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
  orange: cn("bg-statut-orange"),
  red: cn("bg-statut-rouge"),
  violet: cn("bg-statut-violet"),
}
