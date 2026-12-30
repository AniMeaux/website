import { cn } from "@animeaux/core"

import { Icon } from "#i/generated/icon.js"

export function MainPictureChip({ className }: { className?: string }) {
  return (
    <span
      title="Photo principale"
      className={cn(
        "flex size-6 items-center justify-center rounded-full bg-charte-marine icon-3.5 text-charte-jaune",
        className,
      )}
    >
      <Icon href="icon-star-solid" />
      <span className="sr-only">Photo principale</span>
    </span>
  )
}
