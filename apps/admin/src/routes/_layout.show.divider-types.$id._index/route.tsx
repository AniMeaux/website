import * as DropdownMenu from "@radix-ui/react-dropdown-menu"
import type { MetaFunction } from "@remix-run/react"
import { useFetcher, useLoaderData } from "@remix-run/react"

import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { ErrorPage, getErrorTitle } from "#i/core/data-display/error-page.js"
import { ErrorsInlineHelper } from "#i/core/data-display/errors.js"
import { PageLayout } from "#i/core/layout/page.js"
import { Routes } from "#i/core/navigation.js"
import { getPageTitle } from "#i/core/page-title.js"
import { Dialog } from "#i/core/popovers/dialog.js"
import { Icon } from "#i/generated/icon.js"
import { Spacing } from "#i/generated/theme.js"

import type { action } from "./action.server.js"
import { CardDetails } from "./card-details.js"
import { CardExhibitorList } from "./card-exhibitor-list.js"
import { CardSituation } from "./card-situation.js"
import type { loader } from "./loader.server.js"

export { action } from "./action.server.js"
export { loader } from "./loader.server.js"

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  return [
    { title: getPageTitle(data?.dividerType.label ?? getErrorTitle(404)) },
  ]
}

export function ErrorBoundary() {
  return (
    <PageLayout.Content className="grid grid-cols-1">
      <ErrorPage />
    </PageLayout.Content>
  )
}

export default function Route() {
  return (
    <>
      <Header />

      <PageLayout.Content className="grid grid-cols-1 gap-2 md:grid-cols-[minmax(0px,2fr)_minmax(250px,1fr)] md:items-start md:gap-5">
        <div className="grid grid-cols-1 gap-2 md:col-start-2 md:row-start-1 md:gap-5">
          <CardSituation />
          <CardDetails />
        </div>

        <CardExhibitorList />
      </PageLayout.Content>
    </>
  )
}

export function Header() {
  const { dividerType } = useLoaderData<typeof loader>()

  return (
    <PageLayout.Header.Root className="grid grid-cols-auto-auto justify-between gap-5 md:gap-8">
      <PageLayout.Header.Title>{dividerType.label}</PageLayout.Header.Title>

      <div className="grid grid-cols-auto-auto items-center gap-2">
        <Action variant="text" asChild>
          <BaseLink
            to={Routes.show.dividerTypes.id(dividerType.id).edit.toString()}
          >
            Modifier
          </BaseLink>
        </Action>

        <MoreMenu />
      </div>
    </PageLayout.Header.Root>
  )
}

function MoreMenu() {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        <Action isIconOnly variant="text" color="gray">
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
          <MenuItemDelete />
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

function MenuItemDelete() {
  const { exhibitorTotalCount } = useLoaderData<typeof loader>()

  const canDelete = exhibitorTotalCount === 0

  return (
    <Dialog>
      <DropdownMenu.Item onSelect={(event) => event.preventDefault()} asChild>
        <Dialog.Trigger className="grid grid-cols-auto-fr items-center rounded-2 pr-3 text-left text-texte-danger transition-colors ease-in-out hover:bg-charte-creme focus-visible:focus-ring active:bg-charte-creme">
          <span className="flex size-10 items-center justify-center icon-5">
            <Icon href="icon-trash-solid" />
          </span>

          <span className="text-body-emphasis">Supprimer</span>
        </Dialog.Trigger>
      </DropdownMenu.Item>

      {canDelete ? <DialogContentDelete /> : <DialogContentCannotDelete />}
    </Dialog>
  )
}

function DialogContentDelete() {
  const { dividerType } = useLoaderData<typeof loader>()
  const fetcher = useFetcher<typeof action>()

  return (
    <Dialog.Content variant="alert">
      <Dialog.Header>Supprimer {dividerType.label}</Dialog.Header>

      <ErrorsInlineHelper errors={fetcher.data?.errors} />

      <Dialog.Message>
        Êtes-vous sûr de vouloir supprimer{" "}
        <strong className="text-body-emphasis">{dividerType.label}</strong> ?
        <br />
        L’action est irréversible.
      </Dialog.Message>

      <Dialog.Actions>
        <Dialog.CloseAction>Annuler</Dialog.CloseAction>

        <fetcher.Form method="DELETE" className="flex">
          <Dialog.ConfirmAction type="submit">
            Oui, supprimer
            <Action.Loader isLoading={fetcher.state !== "idle"} />
          </Dialog.ConfirmAction>
        </fetcher.Form>
      </Dialog.Actions>
    </Dialog.Content>
  )
}

function DialogContentCannotDelete() {
  const { dividerType, exhibitorTotalCount } = useLoaderData<typeof loader>()

  return (
    <Dialog.Content variant="info">
      <Dialog.Header>Supprimer {dividerType.label}</Dialog.Header>

      <Dialog.Message>
        La cloison ne peut être supprimée tant qu’elle est utilisée (
        {exhibitorTotalCount} exposant{exhibitorTotalCount > 1 ? "s" : ""}).
      </Dialog.Message>

      <Dialog.Actions>
        <Dialog.CloseAction>Fermer</Dialog.CloseAction>
      </Dialog.Actions>
    </Dialog.Content>
  )
}
