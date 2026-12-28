import { cn } from "@animeaux/core"
import { Primitive } from "@animeaux/react-primitives"
import { forwardRef } from "react"

import { Spinner } from "#i/core/loaders/spinner.js"
import { Icon } from "#i/generated/icon.js"

/**
 * - `primary`: main action, there should be only one per screen.
 * - `danger`: opens the confirmation of a destructive action.
 * - `delete`: confirms a destructive action.
 * - `floating`: round button displayed on top of an image.
 * - `ghost`: round button without background.
 * - `text`: link of a card or a helper.
 */
type ActionVariant =
  | "danger"
  | "delete"
  | "floating"
  | "ghost"
  | "primary"
  | "secondary"
  | "soft"
  | "text"

export type ActionColor = "blue" | "gray" | "green" | "orange" | "red"

export type ActionProps = React.ComponentPropsWithoutRef<
  typeof Primitive.button
> & {
  /** Only used by `ghost` and `text` variants. */
  color?: ActionColor
  isIconOnly?: boolean
  variant?: ActionVariant
}

export const Action = Object.assign(
  forwardRef<React.ComponentRef<typeof Primitive.button>, ActionProps>(
    function Action(
      {
        className,
        color = "blue",
        isIconOnly = false,
        variant = "primary",
        ...rest
      },
      ref,
    ) {
      return (
        <Primitive.button
          {...rest}
          ref={ref}
          data-icon-only={isIconOnly}
          className={cn(
            "group/action relative flex flex-none items-center justify-center text-center text-body-emphasis transition-[background-color,color,scale] ease-in-out focus-ring-spaced focus-visible:focus-ring active:scale-95 disabled:opacity-disabled",
            variant === "text"
              ? cn(
                  "h-5.5 min-w-5 gap-1 rounded-2",
                  // Extend the touch area to 40px without changing the layout.
                  "before:absolute before:-inset-x-2 before:-inset-y-2.25",
                )
              : isIconOnly
                ? "size-11 rounded-full"
                : "min-h-11 gap-2 rounded-full px-4",
            VARIANT_CLASS_NAMES[variant],
            variant === "ghost" || variant === "text"
              ? COLOR_CLASS_NAMES[color]
              : undefined,
            className,
          )}
        />
      )
    },
  ),
  {
    Loader: function ActionLoader({ isLoading }: { isLoading: boolean }) {
      return (
        <span
          className={cn(
            "absolute top-0 left-0 flex size-full items-center justify-center rounded-[inherit] bg-inherit transition-opacity ease-in-out",
            isLoading ? "opacity-100" : "opacity-0",
          )}
        >
          <Spinner className="icon-5" />
        </span>
      )
    },

    Icon: function ActionIcon({
      className,
      ...props
    }: React.ComponentPropsWithoutRef<typeof Icon>) {
      return (
        <Icon
          {...props}
          className={cn(
            "icon-4 group-data-[icon-only=true]/action:icon-5",
            className,
          )}
        />
      )
    },
  },
)

const VARIANT_CLASS_NAMES: Record<ActionVariant, string> = {
  danger: cn(
    "bg-fond-blanc text-texte-danger inset-ring-[1.5px] inset-ring-texte-danger hover:bg-doux-rouge",
  ),
  delete: cn("bg-texte-danger text-fond-blanc hover:bg-texte-danger/90"),
  floating: cn("bg-fond-blanc text-charte-marine hover:bg-charte-creme"),
  ghost: cn("hover:bg-charte-creme"),
  primary: cn("bg-charte-marine text-fond-blanc hover:bg-charte-marine/90"),
  secondary: cn(
    "bg-fond-blanc text-charte-marine inset-ring-[1.5px] inset-ring-bordure-champ hover:bg-charte-creme",
  ),
  soft: cn("bg-charte-creme text-charte-marine hover:bg-doux-gris"),
  text: cn(""),
}

const COLOR_CLASS_NAMES: Record<ActionColor, string> = {
  blue: cn("text-texte-lien hover:text-charte-marine"),
  gray: cn("text-texte-secondaire hover:text-charte-marine"),
  green: cn("text-texte-succes hover:text-charte-marine"),
  orange: cn("text-texte-alerte hover:text-charte-marine"),
  red: cn("text-texte-danger hover:text-charte-marine"),
}

export const ProseInlineAction = forwardRef<
  React.ComponentRef<typeof Primitive.button>,
  React.ComponentPropsWithoutRef<typeof Primitive.button> & {
    variant?: ProseInlineActionVariant
  }
>(function ProseInlineAction({ variant = "normal", className, ...rest }, ref) {
  return (
    <Primitive.button
      {...rest}
      ref={ref}
      className={cn(
        // Use a text decoration instead of a border so every line of a long text
        // is underlined.
        "text-left decoration-texte-lien underline-offset-4 focus-ring-spaced focus-visible:focus-ring",
        CLASS_NAME_BY_VARIANT[variant],
        className,
      )}
    />
  )
})

type ProseInlineActionVariant = "subtle" | "normal"

const CLASS_NAME_BY_VARIANT: Record<ProseInlineActionVariant, string> = {
  normal: cn("text-body-emphasis underline decoration-1 hover:decoration-2"),
  subtle: cn("text-body-default decoration-1 hover:underline"),
}
