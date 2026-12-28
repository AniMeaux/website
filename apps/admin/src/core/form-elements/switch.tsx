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
        "relative inline-flex h-7.5 w-13 flex-none cursor-pointer appearance-none rounded-full bg-texte-secondaire p-1 transition-colors focus-ring-spaced checked:bg-texte-succes focus-visible:focus-ring",

        // Extend the touch area to 40px without changing the layout.
        "before:absolute before:-inset-x-1 before:-inset-y-1.25",

        // Thumb.
        "after:pointer-events-none after:aspect-square after:w-5.5 after:rounded-full after:bg-fond-blanc after:transition-transform checked:after:translate-x-5.5",
        className,
      )}
    />
  )
})
