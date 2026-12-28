import { cn } from "@animeaux/core"
import * as RadixDialog from "@radix-ui/react-dialog"
import { createContext, useContext, useMemo } from "react"

import type { ActionProps } from "#i/core/actions.js"
import { Action } from "#i/core/actions.js"
import { Overlay } from "#i/core/popovers/overlay.js"
import type { IconName } from "#i/generated/icon.js"
import { Icon } from "#i/generated/icon.js"

type DialogVariant = "alert" | "info" | "warning"

type DialogContextValue = { variant: DialogVariant }
const DialogContext = createContext<DialogContextValue>({ variant: "alert" })

export function Dialog(props: RadixDialog.DialogProps) {
  return <RadixDialog.Root {...props} />
}

Dialog.Trigger = RadixDialog.Trigger

Dialog.Content = function DialogContent({
  variant,
  children,
}: {
  variant: DialogVariant
  children?: React.ReactNode
}) {
  return (
    <DialogContext.Provider
      value={useMemo<DialogContextValue>(() => ({ variant }), [variant])}
    >
      <RadixDialog.Portal>
        <RadixDialog.Overlay asChild>
          <Overlay />
        </RadixDialog.Overlay>

        <RadixDialog.Content className="fixed inset-x-0 bottom-0 z-30 grid px-safe-4 pb-safe-2 animation-duration-slow out-translate-y-full md:top-[10vh] md:right-auto md:bottom-auto md:left-1/2 md:w-137.5 md:-translate-x-1/2 md:p-0 md:animation-duration-normal md:out-opacity-0 md:out-translate-y-0 data-opened:animate-enter data-closed:animate-exit">
          {/*
           * Because links can't be focused by default, we might focus an
           * element out of order.
           * This div wrapper will receive the focus everytime, the user can
           * then tab in content.
           * https://github.com/radix-ui/primitives/issues/2373
           */}
          <div
            // Explained just above.
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
            tabIndex={0}
            className="flex w-full flex-col gap-4 rounded-4 bg-fond-blanc p-6 shadow-popover-md focus-visible:focus-ring"
          >
            {children}
          </div>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </DialogContext.Provider>
  )
}

Dialog.Header = function DialogHeader({
  children,
}: {
  children?: React.ReactNode
}) {
  const { variant } = useContext(DialogContext)

  return (
    <header className="grid grid-cols-auto-fr gap-2">
      <Icon
        href={VARIANT_ICON[variant]}
        className={cn("icon-5", VARIANT_ICON_CLASS_NAME[variant])}
      />

      <RadixDialog.Title className="text-title-section">
        {children}
      </RadixDialog.Title>
    </header>
  )
}

const VARIANT_ICON: Record<DialogVariant, IconName> = {
  alert: "icon-circle-exclamation-solid",
  info: "icon-circle-info-solid",
  warning: "icon-triangle-exclamation-solid",
}

const VARIANT_ICON_CLASS_NAME: Record<DialogVariant, string> = {
  alert: cn("text-texte-danger"),
  info: cn("text-texte-lien"),
  warning: cn("text-texte-alerte"),
}

Dialog.Message = function DialogMessage({
  children,
}: {
  children?: React.ReactNode
}) {
  return <p>{children}</p>
}

/** Suggests something less definitive than the action being confirmed. */
Dialog.Alternative = function DialogAlternative({
  action,
  children,
}: {
  action: React.ReactNode
  children?: React.ReactNode
}) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-3 bg-doux-jaune px-3 py-2">
      <p className="flex-1 basis-50">{children}</p>
      {action}
    </div>
  )
}

Dialog.Actions = function DialogActions({
  children,
}: {
  children?: React.ReactNode
}) {
  return (
    <footer className="grid auto-cols-fr grid-flow-col gap-3">
      {children}
    </footer>
  )
}

Dialog.CloseAction = function DialogCloseAction({
  children,
  onClick,
}: {
  children?: React.ReactNode
  onClick?: React.MouseEventHandler<HTMLButtonElement>
}) {
  return (
    <RadixDialog.Close asChild>
      <Action type="button" variant="secondary" onClick={onClick}>
        {children}
      </Action>
    </RadixDialog.Close>
  )
}

type DialogConfirmActionProps = Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  "className" | "color"
>

Dialog.ConfirmAction = function DialogConfirmAction(
  props: DialogConfirmActionProps,
) {
  const { variant } = useContext(DialogContext)

  return (
    <Action
      {...props}
      variant={VARIANT_CONFIRM_ACTION_VARIANT[variant]}
      className="w-full"
    />
  )
}

const VARIANT_CONFIRM_ACTION_VARIANT: Record<
  DialogVariant,
  ActionProps["variant"]
> = {
  alert: "delete",
  info: "primary",
  warning: "primary",
}
