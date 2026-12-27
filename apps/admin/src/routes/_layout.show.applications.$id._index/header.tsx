import * as DropdownMenu from "@radix-ui/react-dropdown-menu"
import { useFetcher, useLoaderData } from "@remix-run/react"

import { Action } from "#i/core/actions.js"
import { InlineHelper } from "#i/core/data-display/helper.js"
import { PageLayout } from "#i/core/layout/page.js"
import { Dialog } from "#i/core/popovers/dialog.js"
import { Icon } from "#i/generated/icon.js"
import { Spacing } from "#i/generated/theme.js"
import { SponsorshipCategory } from "#i/show/sponsors/category.js"

import type { action } from "./action.server.js"
import type { loader } from "./loader.server.js"

export function Header() {
  const { application, canDelete } = useLoaderData<typeof loader>()

  return (
    <PageLayout.Header.Root className="grid grid-cols-auto-auto justify-between gap-5 md:gap-8">
      <PageLayout.Header.Title>
        {application.structureName}
      </PageLayout.Header.Title>

      {canDelete ? <MoreMenu /> : null}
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
          <DeleteMenuItem />
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

function DeleteMenuItem() {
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

      <DeleteDialogContent />
    </Dialog>
  )
}

function DeleteDialogContent() {
  const { application } = useLoaderData<typeof loader>()
  const fetcher = useFetcher<typeof action>()

  return (
    <Dialog.Content variant="alert">
      <Dialog.Header>Supprimer {application.structureName}</Dialog.Header>

      <HelperIsExhibitor />

      <HelperIsSponsor />

      <HelperHasAnimations />

      <Dialog.Message>
        Êtes-vous sûr de vouloir supprimer{" "}
        <strong className="text-body-emphasis">
          {application.structureName}
        </strong>
        {" "}?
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

function HelperIsExhibitor() {
  const { application } = useLoaderData<typeof loader>()

  if (application.exhibitor == null) {
    return null
  }

  return (
    <InlineHelper variant="info">
      {application.structureName} est actuellement exposant.
      <br />
      La suppression de la candidature entraînera aussi la suppression de
      l’exposant.
    </InlineHelper>
  )
}

function HelperIsSponsor() {
  const { application } = useLoaderData<typeof loader>()

  if (application.exhibitor?.sponsorship == null) {
    return null
  }

  return (
    <InlineHelper variant="info">
      {application.structureName} est actuellement sponsor{" "}
      {
        SponsorshipCategory.translation[
          application.exhibitor.sponsorship.category
        ]
      }
      .<br />
      La suppression de la candidature entraînera aussi la suppression de son
      sponsoring.
    </InlineHelper>
  )
}

function HelperHasAnimations() {
  const { application } = useLoaderData<typeof loader>()

  const animationCount = application.exhibitor?.animations.length ?? 0

  if (animationCount === 0) {
    return null
  }

  return (
    <InlineHelper variant="warning">
      {application.structureName} a {animationCount}{" "}
      {animationCount > 1 ? "animations" : "animation"} sur scène.
      <br />
      La suppression de la candidature n’affectera pas{" "}
      {animationCount > 1 ? "ces animations" : "cette animation"}.
    </InlineHelper>
  )
}
