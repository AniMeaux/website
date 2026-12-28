import type { MetaFunction } from "@remix-run/react"
import { useFetcher, useLoaderData } from "@remix-run/react"

import { Action } from "#i/core/actions.js"
import { ErrorPage, getErrorTitle } from "#i/core/data-display/error-page.js"
import { InlineHelper } from "#i/core/data-display/helper.js"
import { PageLayout } from "#i/core/layout/page.js"
import { getPageTitle } from "#i/core/page-title.js"
import { Dialog } from "#i/core/popovers/dialog.js"
import { MoreMenu } from "#i/core/popovers/more-menu.js"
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

      <PageLayout.Content className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0px,2fr)_minmax(250px,1fr)] md:items-start md:gap-5">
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

      <MoreMenu>
        <DeleteMenuItem />
      </MoreMenu>
    </PageLayout.Header.Root>
  )
}

function DeleteMenuItem() {
  return (
    <MoreMenu.DeleteItem>
      <DeleteDialogContent />
    </MoreMenu.DeleteItem>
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
