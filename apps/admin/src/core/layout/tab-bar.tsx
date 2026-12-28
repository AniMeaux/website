import { cn } from "@animeaux/core"

import type { BaseLinkProps } from "#i/core/base-link.js"
import { BaseLink } from "#i/core/base-link.js"
import type { IconName } from "#i/generated/icon.js"
import { Icon } from "#i/generated/icon.js"

export function TabBar({ children }: { children?: React.ReactNode }) {
  return (
    <>
      {/*
       * Reserve some space in the main layout to make sure the fixed tab bar
       * doesn't hide anything.
       */}
      <div
        aria-hidden
        className="flex pt-2 pb-safe-2 before:h-11 before:w-2.5 md:hidden"
      />

      <nav className="fixed inset-x-0 bottom-0 z-20 grid auto-cols-fr grid-flow-col gap-2 bg-charte-marine pt-2 px-safe-3 pb-safe-2 md:hidden">
        {children}
      </nav>
    </>
  )
}

TabBar.Item = function TabBarItem({
  icon,
  isActive: isForcedActive = false,
  label,
  to,
}: {
  icon: IconName
  /** Set it when the item is also active for other pages than `to`. */
  isActive?: boolean
  label: string
  to: BaseLinkProps["to"]
}) {
  return (
    <BaseLink
      isNavLink
      to={to}
      title={label}
      className={({ isActive }) =>
        cn(
          "flex h-11 items-center justify-center rounded-full icon-6 transition-colors ease-in-out focus-visible:focus-ring",
          isActive || isForcedActive
            ? "bg-charte-jaune text-charte-marine"
            : "text-fond-blanc hover:bg-fond-blanc/10 active:bg-fond-blanc/10",
        )
      }
    >
      <Icon href={icon} />
      <span className="sr-only">{label}</span>
    </BaseLink>
  )
}
