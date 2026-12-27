import { cn } from "@animeaux/core"
import { forwardRef } from "react"
import type { Except } from "type-fest"

export const Switch = forwardRef<
  React.ComponentRef<"input">,
  Except<React.ComponentPropsWithoutRef<"input">, "type">
>(function Switch({ className, ...props }, ref) {
  return (
    <input
      {...props}
      ref={ref}
      type="checkbox"
      className={cn(
        "inline-flex h-5 w-7.5 cursor-pointer appearance-none rounded-full bg-texte-secondaire p-0.5 transition-colors focus-ring-spaced checked:bg-texte-succes focus-visible:focus-ring",

        // Thumb.
        "after:pointer-events-none after:aspect-square after:w-4 after:rounded-full after:bg-fond-blanc after:transition-transform checked:after:translate-x-2.5",
        className,
      )}
    />
  )
})
