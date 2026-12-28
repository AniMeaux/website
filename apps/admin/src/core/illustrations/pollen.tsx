import { cn } from "@animeaux/core"

import pollen from "#i/images/pollen.png"

/**
 * Pollen, the mascot of the app.
 *
 * It must never be displayed next to a deceased animal, nor in tables of
 * figures.
 *
 * Set its size with a height. The image is sharp up to 130px.
 */
export function Pollen({
  className,
  isFlying = false,
}: {
  className?: string
  isFlying?: boolean
}) {
  return (
    <img
      src={pollen}
      // It only decorates the text it's displayed with.
      alt=""
      width={262}
      height={273}
      className={cn(
        "w-auto flex-none",
        isFlying ? "motion-safe:animate-pollen-fly" : undefined,
        className,
      )}
    />
  )
}
