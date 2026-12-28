import { cn } from "@animeaux/core"
import { Primitive } from "@animeaux/react-primitives"
import { forwardRef } from "react"
import type { Except } from "type-fest"

/**
 * Choices share the width equally, on a single row when they fit. Long lists are
 * displayed in columns so the last row stays aligned with the others.
 *
 * With two choices, `--pair-gap` lets their space match the one between the
 * fields around them. `--choice-min-width` is for long lists with long labels.
 */
export const InputsChoices = forwardRef<
  React.ComponentRef<typeof Primitive.div>,
  React.ComponentPropsWithoutRef<typeof Primitive.div>
>(function InputsChoices({ className, ...props }, ref) {
  return (
    <Primitive.div
      {...props}
      ref={ref}
      className={cn(
        "flex flex-wrap gap-2 *:min-w-min *:basis-0",
        "has-[>:nth-child(2):last-child]:gap-x-(--pair-gap,0.5rem)",
        "max-md:has-[>:nth-child(4)]:not-has-[>:nth-child(6)]:grid max-md:has-[>:nth-child(4)]:not-has-[>:nth-child(6)]:grid-cols-2",
        "has-[>:nth-child(6)]:grid has-[>:nth-child(6)]:grid-cols-[repeat(auto-fill,minmax(var(--choice-min-width,7.5rem),1fr))]",
        className,
      )}
    />
  )
})

/** @deprecated */
export const RadioInputList = InputsChoices

/** @deprecated */
export const CheckboxInputList = InputsChoices

type InputChoiceInputProps = Except<
  React.ComponentPropsWithoutRef<"input">,
  "type"
>

/**
 * An answer to choose in a form or a filter, displayed as a large button.
 */
export const InputChoice = {
  Root: forwardRef<
    React.ComponentRef<"label">,
    React.ComponentPropsWithoutRef<"label">
  >(function InputChoiceRoot({ className, ...props }, ref) {
    return (
      <label
        {...props}
        ref={ref}
        className={cn(
          "relative z-0 flex min-h-11 min-w-25 flex-auto items-center gap-2 px-3 py-2 focus-within:z-10 has-[input:disabled]:opacity-disabled has-[input:enabled]:cursor-pointer",
          className,
        )}
      />
    )
  }),

  Radio: forwardRef<React.ComponentRef<"input">, InputChoiceInputProps>(
    function InputChoiceRadio({ className, ...props }, ref) {
      return (
        <input
          {...props}
          ref={ref}
          type="radio"
          className={cn(INPUT_CLASS_NAME, className)}
        />
      )
    },
  ),

  Checkbox: forwardRef<React.ComponentRef<"input">, InputChoiceInputProps>(
    function InputChoiceCheckbox({ className, ...props }, ref) {
      return (
        <input
          {...props}
          ref={ref}
          type="checkbox"
          className={cn(INPUT_CLASS_NAME, className)}
        />
      )
    },
  ),

  Icon: function InputChoiceIcon({
    className,
    ...props
  }: React.ComponentPropsWithoutRef<"span">) {
    return (
      <span
        {...props}
        className={cn(
          "flex size-5 flex-none items-center justify-center icon-5",
          className,
        )}
      />
    )
  },

  Label: function InputChoiceLabel({
    children,
    className,
    ...props
  }: React.ComponentPropsWithoutRef<"span">) {
    return (
      <span
        {...props}
        // Reserve the space of the bold text so choices don't move when they're
        // selected.
        data-label={typeof children === "string" ? children : undefined}
        className={cn(
          "grid leading-tight peer-checked:text-body-emphasis peer-checked:leading-tight after:invisible after:h-0 after:overflow-hidden after:text-body-emphasis after:content-[attr(data-label)]",
          className,
        )}
      >
        {children}
      </span>
    )
  },
}

// The input is the background of the choice so its native states can be used.
// Safari on iOS gives choices a fixed size, so `inset-0` is not enough to stretch
// them: the size must be explicit.
const INPUT_CLASS_NAME = cn(
  "peer absolute inset-0 -z-10 size-full appearance-none rounded-3 border-2 border-bordure-choix bg-fond-blanc transition-colors ease-in-out checked:border-charte-marine checked:bg-doux-bleu focus-visible:focus-ring enabled:cursor-pointer enabled:hover:border-charte-marine",
)

/** @deprecated */
export const RadioInput = forwardRef<
  React.ComponentRef<typeof InputChoice.Radio>,
  React.ComponentPropsWithoutRef<typeof InputChoice.Radio> & {
    icon?: React.ReactNode
    label: string
  }
>(function RadioInput({ icon, label, className, ...props }, ref) {
  return (
    <InputChoice.Root className={className}>
      <InputChoice.Radio {...props} ref={ref} />

      {icon != null ? <InputChoice.Icon>{icon}</InputChoice.Icon> : null}

      <InputChoice.Label>{label}</InputChoice.Label>
    </InputChoice.Root>
  )
})

/** @deprecated */
export const CheckboxInput = forwardRef<
  React.ComponentRef<typeof InputChoice.Checkbox>,
  React.ComponentPropsWithoutRef<typeof InputChoice.Checkbox> & {
    icon?: React.ReactNode
    label: string
  }
>(function CheckboxInput({ icon, label, className, ...props }, ref) {
  return (
    <InputChoice.Root className={className}>
      <InputChoice.Checkbox {...props} ref={ref} />

      {icon != null ? <InputChoice.Icon>{icon}</InputChoice.Icon> : null}

      <InputChoice.Label>{label}</InputChoice.Label>
    </InputChoice.Root>
  )
})
