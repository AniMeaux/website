import { cn } from "@animeaux/core"
import { forwardRef } from "react"
import type { Except } from "type-fest"

export const Radio = forwardRef<
  React.ComponentRef<"input">,
  Except<React.ComponentPropsWithoutRef<"input">, "type">
>(function Radio({ className, ...props }, ref) {
  return (
    <input
      {...props}
      ref={ref}
      type="radio"
      className={cn(
        "relative inline-flex size-3.5 appearance-none rounded-full bg-charte-marine focus-ring-spaced focus-visible:focus-ring enabled:cursor-pointer",

        // Border.
        "border border-bordure-champ checked:border-charte-marine",

        // Center dot.
        "before:absolute before:top-1/2 before:left-1/2 before:size-3 before:-translate-1/2 before:scale-100 before:rounded-full before:bg-fond-blanc before:transition-transform checked:before:scale-[.33]",
        className,
      )}
    />
  )
})
