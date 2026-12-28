import { cn } from "@animeaux/core"
import * as DropdownMenu from "@radix-ui/react-dropdown-menu"

import type { ActionProps } from "#i/core/actions.js"
import { Action } from "#i/core/actions.js"
import type { BaseLinkProps } from "#i/core/base-link.js"
import { BaseLink } from "#i/core/base-link.js"
import { Dialog } from "#i/core/popovers/dialog.js"
import type { IconName } from "#i/generated/icon.js"
import { Icon } from "#i/generated/icon.js"
import { Spacing } from "#i/generated/theme.js"

export function MoreMenu({
  label = "Plus d’actions",
  variant = "soft",
  children,
}: {
  label?: string
  variant?: Extract<ActionProps["variant"], "ghost" | "soft">
  children: React.ReactNode
}) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Action
          isIconOnly
          variant={variant}
          color="gray"
          title={label}
          aria-label={label}
        >
          <Action.Icon href="icon-ellipsis-solid" />
        </Action>
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          side="bottom"
          align="end"
          sideOffset={Spacing.unitPx * 2}
          collisionPadding={Spacing.unitPx * 2}
          className="z-20 grid w-50 grid-cols-1 gap-2 rounded-3 bg-fond-blanc p-3 shadow-popover-sm -out-translate-y-5 out-opacity-0 data-opened:animate-enter data-closed:animate-exit"
        >
          {children}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

MoreMenu.EditItem = function MoreMenuEditItem({
  to,
}: {
  to: BaseLinkProps["to"]
}) {
  return (
    <>
      <DropdownMenu.Item asChild>
        <BaseLink
          to={to}
          className={cn(ITEM_CLASS_NAME, "text-texte-secondaire")}
        >
          <ItemContent icon="icon-pen-solid">Modifier</ItemContent>
        </BaseLink>
      </DropdownMenu.Item>

      <hr className="border-t border-bordure-ligne last:hidden" />
    </>
  )
}

MoreMenu.LinkItem = function MoreMenuLinkItem({
  icon,
  children,
  ...props
}: Pick<BaseLinkProps, "shouldOpenInNewTarget" | "to"> & {
  icon: IconName
  children: React.ReactNode
}) {
  return (
    <DropdownMenu.Item asChild>
      <BaseLink
        {...props}
        className={cn(ITEM_CLASS_NAME, "text-texte-secondaire")}
      >
        <ItemContent icon={icon}>{children}</ItemContent>
      </BaseLink>
    </DropdownMenu.Item>
  )
}

/** Use it to open a dialog rendered outside of the menu. */
MoreMenu.ActionItem = function MoreMenuActionItem({
  icon,
  isDanger = false,
  onSelect,
  children,
}: {
  icon: IconName
  isDanger?: boolean
  onSelect: () => void
  children: React.ReactNode
}) {
  return (
    <DropdownMenu.Item asChild onSelect={onSelect}>
      <button
        type="button"
        className={cn(
          ITEM_CLASS_NAME,
          isDanger ? "text-texte-danger" : "text-texte-secondaire",
        )}
      >
        <ItemContent icon={icon}>{children}</ItemContent>
      </button>
    </DropdownMenu.Item>
  )
}

MoreMenu.Separator = function MoreMenuSeparator() {
  return <hr className="border-t border-bordure-ligne" />
}

/** `children` is the `Dialog.Content` asking for a confirmation. */
MoreMenu.DeleteItem = function MoreMenuDeleteItem({
  label = "Supprimer",
  children,
}: {
  label?: string
  children: React.ReactNode
}) {
  return (
    <Dialog>
      <DropdownMenu.Item onSelect={(event) => event.preventDefault()} asChild>
        <Dialog.Trigger className={cn(ITEM_CLASS_NAME, "text-texte-danger")}>
          <ItemContent icon="icon-trash-solid">{label}</ItemContent>
        </Dialog.Trigger>
      </DropdownMenu.Item>

      {children}
    </Dialog>
  )
}

const ITEM_CLASS_NAME = cn(
  "grid grid-cols-auto-fr items-center rounded-2 pr-3 text-left transition-colors ease-in-out hover:bg-charte-creme focus-visible:focus-ring active:bg-charte-creme",
)

function ItemContent({
  icon,
  children,
}: {
  icon: IconName
  children: React.ReactNode
}) {
  return (
    <>
      <span className="flex size-10 items-center justify-center icon-5">
        <Icon href={icon} />
      </span>

      <span className="text-body-emphasis">{children}</span>
    </>
  )
}
