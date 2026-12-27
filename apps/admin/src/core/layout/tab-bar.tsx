import { cn } from "@animeaux/core"
import * as DropdownMenu from "@radix-ui/react-dropdown-menu"
import { useState } from "react"

import type { BaseLinkProps } from "#i/core/base-link.js"
import { BaseLink } from "#i/core/base-link.js"
import type { IconName } from "#i/generated/icon.js"
import { Icon } from "#i/generated/icon.js"
import { Spacing } from "#i/generated/theme.js"

export function TabBar({ children }: { children?: React.ReactNode }) {
  return (
    <>
      {/*
       * Reserve some space in the main layout to make sure the fixed tab bar
       * doesn't hide anything.
       */}
      <div
        aria-hidden
        className="flex pt-1 pb-safe-1 before:h-10.25 before:w-2.5 md:hidden"
      />

      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-flow-col gap-2 bg-charte-marine pt-1 px-safe-4 pb-safe-1 md:hidden">
        {children}
      </nav>
    </>
  )
}

TabBar.Item = function TabBarItem({
  icon,
  to,
}: {
  icon: IconName
  to: BaseLinkProps["to"]
}) {
  return (
    <BaseLink
      isNavLink
      to={to}
      className={({ isActive }) =>
        cn(
          "flex items-center justify-center rounded-2 py-2 icon-6.25 transition-colors ease-in-out focus-visible:focus-ring",
          {
            "bg-charte-jaune text-charte-marine": isActive,
            "text-fond-blanc hover:bg-fond-blanc/10 active:bg-fond-blanc/10":
              !isActive,
          },
        )
      }
    >
      <Icon href={icon} />
    </BaseLink>
  )
}

TabBar.Menu = function TabBarMenu({
  icon,
  children,
}: {
  icon: IconName
  children?: React.ReactNode
}) {
  const [isOpened, setIsOpened] = useState(false)

  return (
    <DropdownMenu.Root open={isOpened} onOpenChange={setIsOpened}>
      <DropdownMenu.Trigger
        className={cn(
          "flex items-center justify-center rounded-2 py-2 icon-5 text-fond-blanc transition-colors ease-in-out hover:bg-fond-blanc/10 focus-visible:focus-ring active:bg-fond-blanc/10",
          { "bg-fond-blanc/10": isOpened },
        )}
      >
        <Icon href={icon} />
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          side="top"
          sideOffset={Spacing.unitPx * 2}
          collisionPadding={Spacing.unitPx * 2}
          className="z-20 flex w-50 flex-col gap-2 rounded-3 bg-fond-blanc p-3 shadow-popover-sm out-opacity-0 out-translate-y-5 data-opened:animate-enter data-closed:animate-exit"
        >
          {children}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

TabBar.MenuItem = function TabBarMenuItem({
  icon,
  label,
  to,
}: {
  icon: IconName
  label: string
  to: BaseLinkProps["to"]
}) {
  return (
    <DropdownMenu.Item asChild>
      <BaseLink
        isNavLink
        to={to}
        className="flex rounded-2 transition-colors ease-in-out hover:bg-charte-creme focus-visible:focus-ring active:bg-charte-creme"
      >
        {({ isActive }) => (
          <span
            className={cn(
              "grid w-full grid-cols-auto-fr items-center rounded-2 pr-3 transition-colors ease-in-out",
              isActive
                ? "bg-charte-jaune text-charte-marine"
                : "text-texte-secondaire",
            )}
          >
            <span className="flex size-10 items-center justify-center icon-5">
              <Icon href={icon} />
            </span>

            <span className="text-body-emphasis">{label}</span>
          </span>
        )}
      </BaseLink>
    </DropdownMenu.Item>
  )
}
