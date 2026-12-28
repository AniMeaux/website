import { cn } from "@animeaux/core"

import type { ActionColor } from "#i/core/actions.js"
import { Action } from "#i/core/actions.js"
import { Pollen } from "#i/core/illustrations/pollen.js"
import type { IconName } from "#i/generated/icon.js"
import { Icon } from "#i/generated/icon.js"

type HelperVariant = "error" | "info" | "neutral" | "success" | "warning"

type BlockHelperProps = {
  children?: React.ReactNode
  icon?: IconName
  variant: HelperVariant
}

export function BlockHelper({ children, icon, variant }: BlockHelperProps) {
  return (
    <section
      className={cn(
        "grid grid-flow-col grid-cols-[auto_1fr] items-start gap-2 rounded-4 border p-5",
        VARIANT_CLASS_NAME[variant],
        BLOCK_VARIANT_CLASS_NAME[variant],
      )}
    >
      <span className="flex icon-5">
        <Icon href={icon ?? VARIANT_ICON[variant]} />
      </span>

      <p className="text-body-emphasis">{children}</p>
    </section>
  )
}

const BLOCK_VARIANT_CLASS_NAME: Record<HelperVariant, string> = {
  error: cn("border-doux-rouge"),
  info: cn("border-doux-bleu"),
  neutral: cn("border-bordure-ligne"),
  success: cn("border-doux-vert"),
  warning: cn("border-doux-jaune"),
}

export type InlineHelperProps = {
  action?: React.ReactElement
  children?: React.ReactNode
  icon?: IconName
  variant: HelperVariant
}

export function InlineHelper({
  action,
  children,
  icon,
  variant,
}: InlineHelperProps) {
  return (
    <section
      className={cn(
        "grid grid-flow-col grid-cols-[auto_1fr] items-start gap-2 rounded-2 p-3",
        VARIANT_CLASS_NAME[variant],
      )}
    >
      <span className="flex icon-5">
        <Icon href={icon ?? VARIANT_ICON[variant]} />
      </span>

      <p className="text-body-emphasis">{children}</p>

      {action != null ? (
        <Action asChild variant="text" color={VARIANT_ACTION_COLOR[variant]}>
          {action}
        </Action>
      ) : null}
    </section>
  )
}

const VARIANT_ACTION_COLOR: Record<HelperVariant, ActionColor> = {
  error: "red",
  info: "blue",
  neutral: "gray",
  success: "green",
  warning: "orange",
}

export type DenseHelperProps = {
  children?: React.ReactNode
  className?: string
  icon?: IconName
  variant: HelperVariant
}

export function DenseHelper({
  children,
  className,
  icon,
  variant,
}: DenseHelperProps) {
  return (
    <section
      className={cn(
        "grid grid-flow-col grid-cols-[auto_1fr] items-start gap-1 rounded-2 px-3 py-1",
        VARIANT_CLASS_NAME[variant],
        className,
      )}
    >
      <span className="flex h-5.5 items-center">
        <Icon href={icon ?? VARIANT_ICON[variant]} />
      </span>

      <p className="text-caption-emphasis">{children}</p>
    </section>
  )
}

/**
 * A message from Pollen. Never use it for a deceased animal.
 */
export function PollenHelper({
  action,
  children,
  title,
}: {
  action?: React.ReactNode
  children?: React.ReactNode
  title: React.ReactNode
}) {
  return (
    <section className="flex flex-wrap items-center gap-3 rounded-3 bg-doux-jaune px-3 py-2">
      <div className="grid flex-1 basis-50 grid-cols-auto-fr items-center gap-3">
        <Pollen className="h-11" />

        <div className="flex flex-col">
          <p className="text-body-emphasis">{title}</p>
          {children != null ? <p>{children}</p> : null}
        </div>
      </div>

      {action}
    </section>
  )
}

const VARIANT_CLASS_NAME: Record<HelperVariant, string> = {
  error: cn("bg-doux-rouge text-texte-danger"),
  info: cn("bg-doux-bleu text-texte-lien"),
  neutral: cn("bg-doux-gris text-texte-secondaire"),
  success: cn("bg-doux-vert text-texte-succes"),
  warning: cn("bg-doux-jaune text-texte-alerte"),
}

const VARIANT_ICON: Record<HelperVariant, IconName> = {
  error: "icon-circle-exclamation-solid",
  info: "icon-circle-info-solid",
  neutral: "icon-triangle-exclamation-solid",
  success: "icon-circle-check-solid",
  warning: "icon-triangle-exclamation-solid",
}
