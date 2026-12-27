import * as DropdownMenu from "@radix-ui/react-dropdown-menu"
import type { MetaFunction } from "@remix-run/react"
import { useFetcher, useLoaderData } from "@remix-run/react"

import { Action } from "#i/core/actions.js"
import { ErrorPage, getErrorTitle } from "#i/core/data-display/error-page.js"
import { InlineHelper } from "#i/core/data-display/helper.js"
import { PageLayout } from "#i/core/layout/page.js"
import { getPageTitle } from "#i/core/page-title.js"
import { Dialog } from "#i/core/popovers/dialog.js"
import { Icon } from "#i/generated/icon.js"
import { Spacing } from "#i/generated/theme.js"
import { SponsorshipCategory } from "#i/show/sponsors/category.js"

import { ActionIntent } from "./action.js"
import type { action } from "./action.server.js"
import { CardBilling } from "./card-billing.js"
import { CardContact } from "./card-contact.js"
import { CardDescription } from "./card-description.js"
import { CardDocuments } from "./card-documents.js"
import { CardDogsConfiguration } from "./card-dogs-configuration.js"
import { CardOnStageAnimations } from "./card-on-stage-animations.js"
import { CardOnStandAnimations } from "./card-on-stand-animations.js"
import { CardPerks } from "./card-perks.js"
import { CardPrice } from "./card-price.js"
import { CardProfile } from "./card-profile.js"
import { CardSituation } from "./card-situation.js"
import { CardStandConfiguration } from "./card-stand-configuration.js"
import { CardStructure } from "./card-structure.js"
import type { loader } from "./loader.server.js"

export { action } from "./action.server.js"
export { loader } from "./loader.server.js"

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  return [{ title: getPageTitle(data?.exhibitor.name ?? getErrorTitle(404)) }]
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
          <CardContact />
          <CardProfile />
          <CardStructure />
        </div>

        <div className="grid grid-cols-1 gap-2 md:gap-5">
          <CardPrice />
          <CardBilling />
          <CardDescription />
          <CardStandConfiguration />
          <CardDogsConfiguration />
          <CardPerks />
          <CardDocuments />
          <CardOnStageAnimations />
          <CardOnStandAnimations />
        </div>
      </PageLayout.Content>
    </>
  )
}

function Header() {
  const { exhibitor } = useLoaderData<typeof loader>()

  return (
    <PageLayout.Header.Root className="grid grid-cols-auto-auto justify-between gap-5 md:gap-8">
      <PageLayout.Header.Title>{exhibitor.name}</PageLayout.Header.Title>

      <MoreMenu />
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
  const { exhibitor, sponsor } = useLoaderData<typeof loader>()
  const fetcher = useFetcher<typeof action>()

  return (
    <Dialog.Content variant="alert">
      <Dialog.Header>Supprimer {exhibitor.name}</Dialog.Header>

      {sponsor != null ? (
        <InlineHelper variant="info">
          {exhibitor.name} est actuellement sponsor{" "}
          {SponsorshipCategory.translation[sponsor.category]}.<br />
          La suppression de l’exposant entraînera aussi la suppression de son
          sponsoring.
        </InlineHelper>
      ) : null}

      {exhibitor.animations.length > 0 ? (
        <InlineHelper variant="warning">
          {exhibitor.name} a {exhibitor.animations.length}{" "}
          {exhibitor.animations.length > 1 ? "animations" : "animation"} sur
          scène.
          <br />
          La suppression de l’exposant n’affectera pas{" "}
          {exhibitor.animations.length > 1
            ? "ces animations"
            : "cette animation"}
          .
        </InlineHelper>
      ) : null}

      <Dialog.Message>
        Êtes-vous sûr de vouloir supprimer{" "}
        <strong className="text-body-emphasis">{exhibitor.name}</strong>
        {" "}?
        <br />
        L’action est irréversible.
      </Dialog.Message>

      <Dialog.Actions>
        <Dialog.CloseAction>Annuler</Dialog.CloseAction>

        <fetcher.Form method="DELETE" className="flex">
          <input
            type="hidden"
            name="intent"
            value={ActionIntent.deleteExhibitor}
          />

          <Dialog.ConfirmAction type="submit">
            Oui, supprimer
            <Action.Loader isLoading={fetcher.state !== "idle"} />
          </Dialog.ConfirmAction>
        </fetcher.Form>
      </Dialog.Actions>
    </Dialog.Content>
  )
}
