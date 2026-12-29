import {
  ADOPTABLE_ANIMAL_STATUS,
  cn,
  formatAge,
  getLongLocation,
} from "@animeaux/core"
import { Gender } from "@animeaux/prisma"
import { useFetcher, useLoaderData } from "@remix-run/react"
import { DateTime } from "luxon"

import { AnimalAvatar } from "#i/animals/avatar.js"
import { GENDER_ICON } from "#i/animals/gender.js"
import { getAnimalDisplayName } from "#i/animals/profile/name.js"
import { isDietOver } from "#i/animals/situation/diet.js"
import { SPECIES_TRANSLATION } from "#i/animals/species.js"
import { StatusBadge } from "#i/animals/status.js"
import { Action, ProseInlineAction } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { ItemList, SimpleItem } from "#i/core/data-display/item.js"
import { AvatarCard } from "#i/core/layout/avatar-card.js"
import { ListSearchInput } from "#i/core/list-search.js"
import { Routes } from "#i/core/navigation.js"
import { Dialog } from "#i/core/popovers/dialog.js"
import { DropdownSheet } from "#i/core/popovers/dropdown-sheet.js"
import { MoreMenu } from "#i/core/popovers/more-menu.js"
import { FosterFamilyAvatar } from "#i/foster-families/avatar.js"
import { Icon } from "#i/generated/icon.js"
import { Spacing } from "#i/generated/theme.js"
import { UserAvatar } from "#i/users/avatar.js"

import { createActionFormData } from "./action-form-data.js"
import type { action, loader } from "./route.js"
import { getAnimalWebsiteUrl } from "./website-url.js"

export function HeaderCard() {
  const {
    animal,
    canEdit,
    canSeeFosterFamilyDetails,
    canSeeManagerDetails,
    isNameLiked,
  } = useLoaderData<loader>()

  return (
    <AvatarCard>
      <AvatarCard.BackgroundImage
        imageId={animal.avatar}
        imageAlt={animal.name}
      />

      <AvatarCard.Content>
        <AvatarCard.Avatar>
          <BaseLink
            to={Routes.animals
              .id(animal.id)
              .pictures.pictureId(animal.avatar)
              .toString()}
            className="flex rounded-3 focus-ring-spaced focus-visible:focus-ring"
          >
            <AnimalAvatar animal={animal} loading="eager" size="lg" />
          </BaseLink>
        </AvatarCard.Avatar>

        <AvatarCard.Lines>
          <AvatarCard.FirstLine>
            <div className="grid grid-cols-[auto_minmax(0px,auto)_auto] items-start justify-start gap-1">
              <div
                className={cn(
                  // Same height as a line of the title, which can wrap.
                  "flex h-lh items-center",
                  animal.gender === Gender.FEMALE
                    ? "text-texte-femelle"
                    : "text-texte-lien",
                )}
              >
                <Icon
                  href={GENDER_ICON[animal.gender].solid}
                  className="icon-6 md:icon-7"
                />
              </div>

              <h1>{animal.name}</h1>

              {isNameLiked ? (
                <span
                  title="Nom aimé"
                  className="flex h-lh items-center text-texte-danger"
                >
                  <Icon href="icon-heart-solid" className="icon-4" />
                </span>
              ) : null}
            </div>
          </AvatarCard.FirstLine>

          <p className="text-texte-secondaire">
            {animal.alias != null ? (
              <>
                <span className="text-body-emphasis">{animal.alias}</span>
                {" • "}
              </>
            ) : null}
            {animal.breed?.name ?? SPECIES_TRANSLATION[animal.species]}
            {" • "}
            {formatAge(animal.birthdate)}
          </p>

          <StatusBadge status={animal.status} className="self-start" />
        </AvatarCard.Lines>

        <div className="flex flex-none items-center gap-2 self-start">
          {canEdit ? <HeaderActions className="hidden lg:flex" /> : null}
          <HeaderMenu />
        </div>
      </AvatarCard.Content>

      <AvatarCard.Details>
        <ItemList className="-mx-2 empty:hidden md:flex-row md:flex-wrap md:gap-x-5 md:*:w-auto">
          {animal.fosterFamily != null ? (
            <DropdownSheet>
              <SimpleItem
                icon={
                  <FosterFamilyAvatar
                    fosterFamily={animal.fosterFamily}
                    size="sm"
                  />
                }
              >
                En FA chez{" "}
                <DropdownSheet.Trigger asChild>
                  <ProseInlineAction>
                    {animal.fosterFamily.displayName}
                  </ProseInlineAction>
                </DropdownSheet.Trigger>
                , à {animal.fosterLocation}
              </SimpleItem>

              <DropdownSheet.Portal>
                <DropdownSheet.Content
                  side="bottom"
                  sideOffset={Spacing.unitPx * 2}
                  collisionPadding={Spacing.unitPx * 2}
                >
                  <div className="grid grid-cols-auto-fr items-center gap-2">
                    <FosterFamilyAvatar
                      fosterFamily={animal.fosterFamily}
                      size="md"
                    />
                    <div className="flex flex-col">
                      <span>{animal.fosterFamily.displayName}</span>
                    </div>
                  </div>

                  <hr className="border-t border-bordure-ligne" />

                  <ul className="flex flex-col">
                    <SimpleItem icon={<Icon href="icon-phone-solid" />}>
                      {animal.fosterFamily.phone}
                    </SimpleItem>
                    <SimpleItem icon={<Icon href="icon-envelope-solid" />}>
                      {animal.fosterFamily.email}
                    </SimpleItem>
                    <SimpleItem icon={<Icon href="icon-location-dot-solid" />}>
                      {getLongLocation(animal.fosterFamily)}
                    </SimpleItem>
                  </ul>

                  {canSeeFosterFamilyDetails ? (
                    <>
                      <hr className="border-t border-bordure-ligne" />
                      <BaseLink
                        to={Routes.fosterFamilies
                          .id(animal.fosterFamily.id)
                          .toString()}
                        className="grid cursor-pointer grid-cols-auto-fr items-center rounded-2 pr-3 text-left text-texte-secondaire transition-colors ease-in-out hover:bg-charte-creme focus-visible:focus-ring active:bg-charte-creme"
                      >
                        <span className="flex size-10 items-center justify-center icon-5">
                          <Icon href="icon-ellipsis-solid" />
                        </span>

                        <span className="text-body-emphasis">
                          Voir plus d’informations
                        </span>
                      </BaseLink>
                    </>
                  ) : null}
                </DropdownSheet.Content>
              </DropdownSheet.Portal>
            </DropdownSheet>
          ) : animal.fosterLocation != null ? (
            <SimpleItem icon={<Icon href="icon-house-solid" />}>
              En FA à{" "}
              <strong className="text-body-emphasis">
                {animal.fosterLocation}
              </strong>
            </SimpleItem>
          ) : null}

          {animal.manager != null ? (
            <SimpleItem icon={<UserAvatar user={animal.manager} size="sm" />}>
              Est géré par{" "}
              {canSeeManagerDetails ? (
                <ProseInlineAction asChild>
                  <BaseLink to={Routes.users.id(animal.manager.id).toString()}>
                    {animal.manager.displayName}
                  </BaseLink>
                </ProseInlineAction>
              ) : (
                <strong className="text-body-emphasis">
                  {animal.manager.displayName}
                </strong>
              )}
            </SimpleItem>
          ) : null}

          {animal.nextVaccinationDate != null ? (
            <SimpleItem icon={<Icon href="icon-syringe-solid" />}>
              Prochain vaccin le{" "}
              <strong className="text-body-emphasis">
                {DateTime.fromISO(animal.nextVaccinationDate).toLocaleString(
                  DateTime.DATE_FULL,
                )}
              </strong>
            </SimpleItem>
          ) : null}

          {animal.diet?.isSpecific && !isDietOver(animal.diet) ? (
            <SimpleItem icon={<Icon href="icon-bowl-food-solid" />}>
              Alimentation :{" "}
              <strong className="text-body-emphasis">{animal.diet.food}</strong>
              {animal.diet.quantity != null
                ? `, ${animal.diet.quantity}`
                : null}
            </SimpleItem>
          ) : null}
        </ItemList>

        {canEdit ? <HeaderActions className="lg:hidden" /> : null}
      </AvatarCard.Details>
    </AvatarCard>
  )
}

function HeaderActions({ className }: { className?: string }) {
  const { animal } = useLoaderData<loader>()

  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      <Action asChild>
        <BaseLink to={Routes.animals.id(animal.id).edit.situation.toString()}>
          Changer la situation
        </BaseLink>
      </Action>

      <Action asChild variant="secondary">
        <BaseLink to={Routes.animals.id(animal.id).edit.profile.toString()}>
          Modifier
        </BaseLink>
      </Action>
    </div>
  )
}

function HeaderMenu() {
  const { animal, canEdit, canLikeName, isNameLiked } = useLoaderData<loader>()
  const fetcher = useFetcher<action>()
  const isOnline = ADOPTABLE_ANIMAL_STATUS.includes(animal.status)

  if (!isOnline && !canEdit && !canLikeName) {
    return null
  }

  return (
    <MoreMenu>
      {isOnline ? (
        <MoreMenu.LinkItem
          icon="icon-globe-solid"
          shouldOpenInNewTarget
          to={getAnimalWebsiteUrl(animal.id)}
        >
          Voir sur le site
        </MoreMenu.LinkItem>
      ) : null}

      {canLikeName ? (
        <MoreMenu.ActionItem
          icon={isNameLiked ? "icon-heart-crack-solid" : "icon-heart-solid"}
          onSelect={() =>
            fetcher.submit(
              createActionFormData("LIKE_NAME", { isEnabled: !isNameLiked }),
              { method: "POST" },
            )
          }
        >
          {isNameLiked ? "Je n’aime plus ce nom" : "J’aime ce nom"}
        </MoreMenu.ActionItem>
      ) : null}

      {canEdit ? (
        <>
          <hr className="border-t border-bordure-ligne first:hidden" />

          <MoreMenu.DeleteItem>
            <DeleteDialogContent />
          </MoreMenu.DeleteItem>
        </>
      ) : null}
    </MoreMenu>
  )
}

function DeleteDialogContent() {
  const { animal } = useLoaderData<loader>()
  const fetcher = useFetcher<action>()

  return (
    <Dialog.Content variant="alert">
      <Dialog.Header>
        Supprimer la fiche de {getAnimalDisplayName(animal)} ?
      </Dialog.Header>

      <Dialog.Message>
        À utiliser pour une fiche créée par erreur. Toutes les informations et
        les photos seront supprimées, c’est définitif.
      </Dialog.Message>

      <Dialog.Alternative
        action={
          <Action asChild variant="secondary">
            <BaseLink
              to={Routes.animals.id(animal.id).edit.situation.toString()}
            >
              Changer la situation
            </BaseLink>
          </Action>
        }
      >
        <strong className="text-body-emphasis">
          {animal.gender === Gender.FEMALE
            ? "Elle a quitté l’association ?"
            : "Il a quitté l’association ?"}
        </strong>
        <br />
        Mieux vaut changer sa situation.
      </Dialog.Alternative>

      <Dialog.Actions>
        <Dialog.CloseAction>Annuler</Dialog.CloseAction>

        <fetcher.Form method="DELETE" className="flex">
          <ListSearchInput />

          <Dialog.ConfirmAction type="submit">
            Oui, supprimer
          </Dialog.ConfirmAction>
        </fetcher.Form>
      </Dialog.Actions>
    </Dialog.Content>
  )
}
