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
    <nav className="sticky top-0 hidden h-screen bg-charte-marine pt-safe-2 pr-5 pb-safe-5 pl-safe-5 md:flex">
      <div
        className={cn(
          "flex h-full flex-col gap-8 transition-[width] duration-slow ease-in-out",
          isOpened ? "w-52.5" : "w-10",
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
  alt,
}: {
  to: BaseLinkProps["to"]
  logo: string
  alt: string
}) {
  return (
    <BaseLink
      to={to}
      className="flex flex-none overflow-hidden rounded-2 p-1 transition-colors ease-in-out hover:bg-fond-blanc/10 focus-visible:focus-ring active:bg-fond-blanc/10"
    >
      <img src={logo} alt={alt} className="h-7.5 object-cover object-left" />
    </BaseLink>
  )
}

SideBar.Content = function SideBarContent({
  children,
}: {
  children?: React.ReactNode
}) {
  return (
    <div className="flex flex-1 flex-col justify-start gap-2">{children}</div>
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
        "flex flex-none items-center overflow-hidden rounded-2 text-left text-fond-blanc transition-colors ease-in-out hover:bg-fond-blanc/10 focus-visible:focus-ring aria-[current=page]:bg-charte-jaune aria-[current=page]:text-charte-marine aria-[current=page]:hover:bg-charte-jaune",
      )}
    />
  )
}

SideBar.ItemIcon = function SideBarItemIcon(
  props: React.ComponentPropsWithoutRef<typeof Icon>,
) {
  return (
    <span className="flex size-10 flex-none items-center justify-center icon-5">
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
