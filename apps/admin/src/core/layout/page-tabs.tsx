import { cn } from "@animeaux/core"

import { BaseLink } from "#i/core/base-link.js"

/** Sections of a page, the current one is in the URL. */
export function PageTabs({ children }: { children?: React.ReactNode }) {
  return (
    <nav aria-label="Sections de la fiche" className="flex gap-1">
      {children}
    </nav>
  )
}

PageTabs.Link = function PageTabsLink({
  isActive,
  to,
  children,
}: {
  isActive: boolean
  to: string
  children?: React.ReactNode
}) {
  return (
    <BaseLink
      replace
      to={to}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "flex min-h-10 flex-none items-center rounded-full px-3 text-body-emphasis transition-colors ease-in-out focus-ring-spaced focus-visible:focus-ring",
        isActive ? "bg-charte-marine text-fond-blanc" : "hover:bg-doux-gris",
      )}
    >
      {children}
    </BaseLink>
  )
}
