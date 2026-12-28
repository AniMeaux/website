import { useFetcher, useLoaderData } from "@remix-run/react"

import { Action } from "#i/core/actions.js"
import { InlineHelper } from "#i/core/data-display/helper.js"
import { PageLayout } from "#i/core/layout/page.js"
import { Dialog } from "#i/core/popovers/dialog.js"
import { MoreMenu } from "#i/core/popovers/more-menu.js"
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

      {canDelete ? (
        <MoreMenu>
          <DeleteMenuItem />
        </MoreMenu>
      ) : null}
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
