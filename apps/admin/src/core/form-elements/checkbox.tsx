import { cn } from "@animeaux/core"
import { forwardRef } from "react"
import type { Except } from "type-fest"

import { Icon } from "#i/generated/icon.js"

export const Checkbox = forwardRef<
  React.ComponentRef<"input">,
  Except<React.ComponentPropsWithoutRef<"input">, "type">
>(function Checkbox({ className, ...props }, ref) {
  return (
    <span className={cn("relative flex", className)}>
      <input
        {...props}
        ref={ref}
        type="checkbox"
        className="relative inline-flex size-3.5 appearance-none rounded-1 border border-bordure-champ bg-fond-blanc transition-colors focus-ring-spaced checked:border-charte-marine checked:bg-charte-marine focus-visible:focus-ring enabled:cursor-pointer"
      />

      <Icon
        href="icon-check-solid"
        className="absolute top-1/2 left-1/2 -translate-1/2 icon-2.5 text-fond-blanc"
      />
    </span>
  )
})
