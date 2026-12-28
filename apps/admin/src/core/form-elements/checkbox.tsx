import { cn } from "@animeaux/core"
import { forwardRef } from "react"
import type { Except } from "type-fest"

import { Icon } from "#i/generated/icon.js"

/**
 * An option to turn on in a form.
 * To choose among several answers, use `InputChoice` instead.
 */
export const Checkbox = forwardRef<
  React.ComponentRef<"input">,
  Except<React.ComponentPropsWithoutRef<"input">, "type"> & {
    label: React.ReactNode
  }
>(function Checkbox({ className, label, ...props }, ref) {
  return (
    <label
      className={cn(
        "flex min-h-11 items-center gap-3 has-[input:disabled]:opacity-disabled has-[input:enabled]:cursor-pointer",
        className,
      )}
    >
      <span className="relative flex flex-none">
        <input
          {...props}
          ref={ref}
          type="checkbox"
          className="size-5.5 appearance-none rounded-1 border-[1.5px] border-bordure-champ bg-fond-blanc transition-colors focus-ring-spaced checked:border-charte-marine checked:bg-charte-marine focus-visible:focus-ring enabled:cursor-pointer"
        />

        <Icon
          href="icon-check-solid"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-1/2 icon-3.5 text-fond-blanc"
        />
      </span>

      <span>{label}</span>
    </label>
  )
})
