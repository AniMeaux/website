import { cn } from "@animeaux/core"
import { Primitive } from "@animeaux/react-primitives"
import { forwardRef } from "react"

import { Spinner } from "#i/core/loaders/spinner.js"
import { Icon } from "#i/generated/icon.js"

type ActionVariant = "primary" | "secondary" | "text" | "translucid"

export type ActionColor = "black" | "blue" | "gray" | "green" | "orange" | "red"

export type ActionProps = React.ComponentPropsWithoutRef<
  typeof Primitive.button
> & {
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
          className={cn(
            "relative flex flex-none items-center justify-center gap-1 ease-in-out focus-ring-spaced focus-visible:focus-ring active:scale-95 disabled:opacity-disabled",
            VARIANT_CLASS_NAME[variant]({ isIconOnly }),
            COLOR_CLASS_NAMES[variant][color],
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
      return <Icon {...props} className={cn("icon-5", className)} />
    },
  },
)

const VARIANT_CLASS_NAME: Record<
  ActionVariant,
  (args: { isIconOnly: boolean }) => string
> = {
  primary: ({ isIconOnly }) =>
    cn(
      "h-10 min-w-10 rounded-2 text-body-emphasis transition-[background-color,scale]",
      isIconOnly ? "px-3" : "px-5",
    ),
  secondary: ({ isIconOnly }) =>
    cn(
      "h-10 min-w-10 rounded-2 text-body-emphasis transition-[background-color,scale]",
      isIconOnly ? "px-3" : "px-5",
    ),
  text: () =>
    cn("h-5.5 min-w-5 rounded-2 text-body-emphasis transition-[color,scale]"),
  translucid: ({ isIconOnly }) =>
    cn(
      "h-10 min-w-10 rounded-2 text-body-emphasis transition-[background-color,scale]",
      isIconOnly ? "px-3" : "px-5",
    ),
}

const COLOR_CLASS_NAMES: Record<ActionVariant, Record<ActionColor, string>> = {
  primary: {
    black: cn(""),
    blue: cn("bg-charte-marine text-fond-blanc hover:bg-charte-marine/90"),
    gray: cn(""),
    green: cn(""),
    orange: cn(""),
    red: cn(""),
  },
  secondary: {
    black: cn(""),
    blue: cn("bg-doux-bleu text-texte-lien hover:bg-doux-bleu/70"),
    gray: cn("bg-charte-creme text-charte-marine hover:bg-doux-gris"),
    green: cn("bg-doux-vert text-texte-succes hover:bg-doux-vert/70"),
    orange: cn("bg-doux-jaune text-texte-alerte hover:bg-doux-jaune/70"),
    red: cn("bg-doux-rouge text-texte-danger hover:bg-doux-rouge/70"),
  },
  text: {
    black: cn(""),
    blue: cn("text-texte-lien hover:text-charte-marine"),
    gray: cn("text-texte-secondaire hover:text-charte-marine"),
    green: cn("text-texte-succes hover:text-charte-marine"),
    orange: cn("text-texte-alerte hover:text-charte-marine"),
    red: cn("text-texte-danger hover:text-charte-marine"),
  },
  translucid: {
    black: cn("bg-charte-marine/50 text-fond-blanc hover:bg-charte-marine/70"),
    blue: cn(""),
    gray: cn(""),
    green: cn(""),
    orange: cn(""),
    red: cn(""),
  },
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
        "relative focus-ring-spaced after:absolute after:bottom-0 after:left-0 after:w-full after:border-b after:border-texte-lien focus-visible:focus-ring",
        CLASS_NAME_BY_VARIANT[variant],
        className,
      )}
    />
  )
})

type ProseInlineActionVariant = "subtle" | "normal"

const CLASS_NAME_BY_VARIANT: Record<ProseInlineActionVariant, string> = {
  normal: cn("text-body-emphasis hover:after:border-b-2"),
  subtle: cn("text-body-default after:opacity-0 hover:after:opacity-100"),
}
