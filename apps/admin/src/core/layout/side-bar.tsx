import { cn } from "@animeaux/core"
import { Primitive } from "@animeaux/react-primitives"

import type { BaseLinkProps } from "#i/core/base-link.js"
import { BaseLink } from "#i/core/base-link.js"
import { Icon } from "#i/generated/icon.js"

export type SideBarProps = {
  isOpened: boolean
  onIsOpenedChange: () => void
  children?: React.ReactNode
}

export function SideBar({
  isOpened,
  onIsOpenedChange,
  children,
}: SideBarProps) {
  return (
    <nav className="sticky top-0 hidden h-screen bg-charte-marine py-safe-4 pr-3 pl-safe-3 md:flex">
      <div
        data-collapsed={!isOpened}
        className={cn(
          "group/side-bar flex h-full flex-col gap-1 transition-[width] duration-slow ease-in-out",
          isOpened ? "w-53.25" : "w-11",
        )}
      >
        {children}

        <SideBar.Item asChild>
          <button onClick={onIsOpenedChange}>
            <SideBar.ItemIcon
              href={
                isOpened ? "icon-angles-left-solid" : "icon-angles-right-solid"
              }
            />
            <SideBar.ItemContent>Réduire</SideBar.ItemContent>
          </button>
        </SideBar.Item>
      </div>
    </nav>
  )
}

SideBar.RootItem = function SideBarRootItem({
  to,
  logo,
  name,
}: {
  to: BaseLinkProps["to"]
  logo: string
  name: string
}) {
  return (
    <BaseLink
      to={to}
      className="mb-5 flex flex-none items-center gap-2 overflow-hidden rounded-2 pl-2 transition-[background-color,padding] ease-in-out group-data-[collapsed=true]/side-bar:pl-0.5 hover:bg-fond-blanc/10 focus-visible:focus-ring active:bg-fond-blanc/10"
    >
      <img src={logo} alt="" className="size-11 flex-none object-contain" />
      <span className="text-title-hero-small text-fond-blanc">{name}</span>
    </BaseLink>
  )
}

SideBar.Content = function SideBarContent({
  children,
}: {
  children?: React.ReactNode
}) {
  return (
    // The negative margin keeps the focus ring of the items visible.
    <div className="-m-1 scrollbars-none flex flex-1 flex-col justify-start gap-1 overflow-y-auto p-1">
      {children}
    </div>
  )
}

SideBar.Item = function SideBarItem({
  className,
  ...rest
}: React.ComponentPropsWithoutRef<typeof Primitive.span>) {
  return (
    <Primitive.span
      {...rest}
      className={cn(
        "flex flex-none items-center overflow-hidden rounded-full text-left text-fond-blanc transition-colors ease-in-out hover:bg-fond-blanc/10 focus-visible:focus-ring aria-[current=page]:bg-charte-jaune aria-[current=page]:text-charte-marine aria-[current=page]:hover:bg-charte-jaune",
      )}
    />
  )
}

SideBar.ItemIcon = function SideBarItemIcon(
  props: React.ComponentPropsWithoutRef<typeof Icon>,
) {
  return (
    <span className="flex size-11 flex-none items-center justify-center icon-5">
      <Icon {...props} />
    </span>
  )
}

SideBar.ItemContent = function SideBarItemContent({
  children,
}: {
  children?: React.ReactNode
}) {
  return (
    <span className="flex-1 truncate pr-3 text-body-emphasis">{children}</span>
  )
}
