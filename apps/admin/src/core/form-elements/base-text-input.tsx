import { cn, fromBooleanAttribute } from "@animeaux/core"
import { Primitive } from "@animeaux/react-primitives"
import { createElement, forwardRef } from "react"

import { ensureArray } from "#i/core/collections.js"

type BaseTextInputVariant = "outlined" | "search" | "transparent"

export const BaseTextInput = Object.assign(
  forwardRef<
    React.ComponentRef<typeof Primitive.input>,
    React.ComponentPropsWithoutRef<typeof Primitive.input> & {
      variant?: BaseTextInputVariant
      leftAdornmentCount: number
      rightAdornmentCount: number
      hideFocusRing?: boolean
    }
  >(function BaseTextInput(
    {
      variant = "outlined",
      leftAdornmentCount,
      rightAdornmentCount,
      hideFocusRing = false,
      className,
      ...rest
    },
    ref,
  ) {
    return (
      <Primitive.input
        {...rest}
        ref={ref}
        className={cn(
          "min-h-11 w-full min-w-0 appearance-none py-2 text-left inset-ring-[1.5px] transition-colors ease-in-out placeholder:text-texte-secondaire aria-invalid:inset-ring-texte-danger data-invalid:inset-ring-texte-danger",
          hideFocusRing
            ? "focus-visible:outline-hidden"
            : "focus-visible:focus-ring",
          INPUT_VARIANT_CLASS_NAMES[variant],
          // Reserve 36px per adornment, with a spacing of 4px on each side.
          {
            "pl-3": leftAdornmentCount === 0,
            "pl-11": leftAdornmentCount === 1,
          },
          {
            "pr-3": rightAdornmentCount === 0,
            "pr-11": rightAdornmentCount === 1,
            "pr-20": rightAdornmentCount === 2,
          },
          className,
        )}
      />
    )
  }),
  {
    Root: forwardRef<
      React.ComponentRef<typeof Primitive.span>,
      React.ComponentPropsWithoutRef<typeof Primitive.span>
    >(function BaseTextInputRoot({ className, ...rest }, ref) {
      return (
        <Primitive.span
          {...rest}
          ref={ref}
          className={cn(
            "relative inline-flex",
            fromBooleanAttribute(rest["aria-disabled"])
              ? "opacity-disabled"
              : undefined,
            className,
          )}
        />
      )
    }),

    AdornmentContainer: forwardRef<
      React.ComponentRef<typeof Primitive.span>,
      Omit<
        React.ComponentPropsWithoutRef<typeof Primitive.span>,
        "children"
      > & {
        side: "left" | "right"
        adornment: React.ReactNode | React.ReactNode[]
      }
    >(function BaseTextInputAdornmentContainer(
      { side, adornment, className, ...rest },
      ref,
    ) {
      const adornments = ensureArray(adornment)
      if (adornments.length === 0) {
        return null
      }

      // Use `createElement` instead of JSX so we can spread `adornments` as
      // children without adding keys.
      return createElement(
        Primitive.span,
        {
          ...rest,
          ref,
          className: cn(
            "pointer-events-none absolute top-0 flex items-center p-1",
            side === "left" ? "left-0" : "right-0",
            className,
          ),
        },
        ...adornments,
      )
    }),

    Adornment: forwardRef<
      React.ComponentRef<typeof Primitive.span>,
      React.ComponentPropsWithoutRef<typeof Primitive.span>
    >(function BaseTextInputAdornment({ className, ...rest }, ref) {
      return (
        <Primitive.span
          {...rest}
          ref={ref}
          className={cn(
            "flex size-9 flex-none items-center justify-center icon-5 text-texte-secondaire",
            className,
          )}
        />
      )
    }),

    ActionAdornment: forwardRef<
      React.ComponentRef<"button">,
      React.ComponentPropsWithoutRef<"button">
    >(function BaseTextInputActionAdornment({ className, ...rest }, ref) {
      return (
        <BaseTextInput.Adornment asChild>
          <button
            {...rest}
            ref={ref}
            type="button"
            className={cn(
              "pointer-events-auto relative cursor-pointer rounded-full transition-colors ease-in-out before:absolute before:-inset-1 hover:bg-charte-creme focus-visible:focus-ring",
              className,
            )}
          />
        </BaseTextInput.Adornment>
      )
    }),

    /** Placeholder of the inputs that are not actual `<input>`. */
    Placeholder: function BaseTextInputPlaceholder({
      children,
    }: {
      children: React.ReactNode
    }) {
      return <span className="text-texte-secondaire">{children}</span>
    },
  },
)

const INPUT_VARIANT_CLASS_NAMES: Record<BaseTextInputVariant, string> = {
  outlined: cn("rounded-3 bg-fond-blanc inset-ring-bordure-champ"),
  search: cn("rounded-full bg-fond-blanc inset-ring-fond-blanc"),
  transparent: cn("rounded-3 bg-transparent inset-ring-transparent"),
}
