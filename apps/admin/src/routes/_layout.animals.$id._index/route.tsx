import { cn, formatAge } from "@animeaux/core"
import { Gender, Status, UserGroup } from "@animeaux/prisma"
import { zu } from "@animeaux/zod-utils"
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/node"
import { json, redirect } from "@remix-run/node"
import { useFetcher, useLoaderData } from "@remix-run/react"
import { DateTime } from "luxon"

import { AgreementItem } from "#i/animals/agreements.js"
import { AnimalAvatar } from "#i/animals/avatar.js"
import { GENDER_ICON } from "#i/animals/gender.js"
import { ActionFormData as ProfileActionFormData } from "#i/animals/profile/form.js"
import { getAnimalDisplayName } from "#i/animals/profile/name.js"
import { ActionFormData as SituationActionFormData } from "#i/animals/situation/form.js"
import { getSpeciesLabels, SPECIES_ICON } from "#i/animals/species.js"
import { StatusBadge } from "#i/animals/status.js"
import { Action } from "#i/core/actions.js"
import type { BaseLinkProps } from "#i/core/base-link.js"
import { BaseLink } from "#i/core/base-link.js"
import { Comment } from "#i/core/data-display/comment.js"
import { SimpleEmpty } from "#i/core/data-display/empty.js"
import { ErrorPage, getErrorTitle } from "#i/core/data-display/error-page.js"
import { DynamicImage } from "#i/core/data-display/image.js"
import { ItemList, SimpleItem } from "#i/core/data-display/item.js"
import { ARTICLE_COMPONENTS, Markdown } from "#i/core/data-display/markdown.js"
import { db } from "#i/core/db.server.js"
import { NotFoundError } from "#i/core/errors.server.js"
import { assertIsDefined } from "#i/core/is-defined.server.js"
import { AvatarCard } from "#i/core/layout/avatar-card.js"
import { Card } from "#i/core/layout/card.js"
import { PageLayout } from "#i/core/layout/page.js"
import { getListPath, ListSearchInput } from "#i/core/list-search.js"
import { Routes } from "#i/core/navigation.js"
import { getPageTitle } from "#i/core/page-title.js"
import { Dialog } from "#i/core/popovers/dialog.js"
import { prisma } from "#i/core/prisma.server.js"
import { notFound } from "#i/core/response.server.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import { Icon } from "#i/generated/icon.js"
import { hasGroups } from "#i/users/groups.js"

import { SituationCard } from "./situation-card.js"

const ParamsSchema = zu.object({
  id: zu.string().uuid(),
})

export type loader = typeof loader

export async function loader({ request, params }: LoaderFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
    UserGroup.VETERINARIAN,
    UserGroup.VOLUNTEER,
  ])

  const result = ParamsSchema.safeParse(params)
  if (!result.success) {
    throw notFound()
  }

  const isCurrentUserAnimalAdmin = hasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
    UserGroup.VETERINARIAN,
  ])

  const canSeeComments = hasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
  ])

  const animal = await prisma.animal.findUnique({
    where: { id: result.data.id },
    select: {
      adoptionDate: true,
      adoptionOption: true,
      alias: true,
      avatar: true,
      birthdate: true,
      breed: { select: { name: true } },
      color: { select: { name: true } },
      description: true,
      freeCity: true,
      freeComment: true,
      gender: true,
      id: true,
      isOkCats: true,
      isOkChildren: true,
      isOkDogs: true,
      manager: { select: { id: true, displayName: true, groups: true } },
      name: true,
      pickUpDate: true,
      pickUpLocation: true,
      pickUpReason: true,
      pictures: true,
      screeningFiv: true,
      screeningFelv: true,
      species: true,
      status: true,

      ...(isCurrentUserAnimalAdmin
        ? {
            comments: canSeeComments,
            diagnosis: true,
            fosterFamily: {
              select: {
                availability: true,
                address: true,
                city: true,
                displayName: true,
                email: true,
                id: true,
                phone: true,
                zipCode: true,
              },
            },
            iCadNumber: true,
            isSterilizationMandatory: true,
            isSterilized: true,
            isVaccinationMandatory: true,
            nextVaccinationDate: true,
          }
        : {}),
    },
  })

  assertIsDefined(animal)

  const canEdit = hasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
  ])

  const canSeeFosterFamilyDetails = hasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
  ])

  const canSeeManagerDetails = hasGroups(currentUser, [UserGroup.ADMIN])

  return json({
    animal,
    canEdit,
    canSeeFosterFamilyDetails,
    canSeeManagerDetails,
  })
}

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  const animal = data?.animal
  if (animal == null) {
    return [{ title: getPageTitle(getErrorTitle(404)) }]
  }

  return [{ title: getPageTitle(getAnimalDisplayName(animal)) }]
}

export async function action({ request, params }: ActionFunctionArgs) {
  if (request.method.toUpperCase() !== "DELETE") {
    throw notFound()
  }

  const currentUser = await db.currentUser.get(request, {
    select: { id: true, groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
  ])

  const result = zu.string().uuid().safeParse(params["id"])
  if (!result.success) {
    throw notFound()
  }

  try {
    await db.animal.delete(result.data, currentUser)
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw notFound()
    }

    throw error
  }

  // We are forced to redirect to avoid re-calling the loader with a
  // non-existing aniaml.
  throw redirect(
    getListPath(Routes.animals.toString(), await request.formData()),
  )
}

export function ErrorBoundary() {
  return <ErrorPage />
}

export default function Route() {
  const { canEdit } = useLoaderData<typeof loader>()

  return (
    <PageLayout.Root>
      <PageLayout.Content className="flex flex-col gap-3 md:gap-5">
        <HeaderCard />

        <section className="grid grid-cols-1 gap-3 md:hidden">
          <ProfileCard />
          <AgreementsCard />
          <SituationCard />
          <CommentsCard />
          <DescriptionCard />
          <PicturesCard />
          {canEdit ? <ActionCard /> : null}
        </section>

        <section className="hidden md:grid md:grid-cols-[minmax(0px,2fr)_minmax(250px,1fr)] md:items-start md:gap-5">
          <section className="md:flex md:flex-col md:gap-5">
            <ProfileCard />
            <AgreementsCard />
            <DescriptionCard />
            <PicturesCard />
          </section>

          <aside className="md:flex md:flex-col md:gap-5">
            <SituationCard />
            <CommentsCard />
            {canEdit ? <ActionCard /> : null}
          </aside>
        </section>
      </PageLayout.Content>
    </PageLayout.Root>
  )
}

function HeaderCard() {
  const { animal } = useLoaderData<typeof loader>()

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
            <div className="grid grid-cols-[auto_minmax(0px,auto)] items-start justify-start gap-1">
              <div
                className={cn(
                  "flex h-5.5 items-center",
                  animal.gender === Gender.FEMALE
                    ? "text-texte-femelle"
                    : "text-texte-lien",
                )}
              >
                <Icon href={GENDER_ICON[animal.gender].solid} />
              </div>

              <h1>{animal.name}</h1>
            </div>
          </AvatarCard.FirstLine>

          {animal.alias != null ? (
            <AvatarCard.SecondLine>
              <p>{animal.alias}</p>
            </AvatarCard.SecondLine>
          ) : null}

          <StatusBadge status={animal.status} className="self-start" />
        </AvatarCard.Lines>
      </AvatarCard.Content>
    </AvatarCard>
  )
}

function ProfileCard() {
  const { canEdit, animal } = useLoaderData<typeof loader>()

  return (
    <Card>
      <Card.Header>
        <Card.Title>Profile</Card.Title>

        {canEdit ? (
          <Action asChild variant="text">
            <BaseLink to={Routes.animals.id(animal.id).edit.profile.toString()}>
              Modifier
            </BaseLink>
          </Action>
        ) : null}
      </Card.Header>

      <Card.Content>
        <ItemList>
          <SimpleItem icon={<Icon href={SPECIES_ICON[animal.species]} />}>
            {getSpeciesLabels(animal)}
          </SimpleItem>

          <SimpleItem icon={<Icon href="icon-cake-candles-solid" />}>
            {DateTime.fromISO(animal.birthdate).toLocaleString(
              DateTime.DATE_FULL,
            )}{" "}
            ({formatAge(animal.birthdate)})
          </SimpleItem>

          {animal.iCadNumber != null ? (
            <SimpleItem icon={<Icon href="icon-fingerprint-solid" />}>
              I-CAD : {animal.iCadNumber}
            </SimpleItem>
          ) : null}
        </ItemList>
      </Card.Content>
    </Card>
  )
}

function AgreementsCard() {
  const { canEdit, animal } = useLoaderData<typeof loader>()

  return (
    <Card>
      <Card.Header>
        <Card.Title>Ententes</Card.Title>

        {canEdit ? (
          <Action asChild variant="text">
            <BaseLink to={Routes.animals.id(animal.id).edit.profile.toString()}>
              Modifier
            </BaseLink>
          </Action>
        ) : null}
      </Card.Header>

      <Card.Content>
        <ul className="grid grid-cols-3 gap-2">
          <AgreementItem entity="cats" value={animal.isOkCats} />
          <AgreementItem entity="dogs" value={animal.isOkDogs} />
          <AgreementItem entity="babies" value={animal.isOkChildren} />
        </ul>
      </Card.Content>
    </Card>
  )
}

function CommentsCard() {
  const { canEdit, animal } = useLoaderData<typeof loader>()

  if (animal.comments == null) {
    return null
  }

  return (
    <Card>
      <Card.Header>
        <Card.Title>Commentaires privés</Card.Title>

        {canEdit ? (
          <Action asChild variant="text">
            <BaseLink
              to={{
                pathname: Routes.animals
                  .id(animal.id)
                  .edit.situation.toString(),
                hash: SituationActionFormData.keys.comments,
              }}
            >
              Modifier
            </BaseLink>
          </Action>
        ) : null}
      </Card.Header>

      <Card.Content>
        <Comment>{animal.comments}</Comment>
      </Card.Content>
    </Card>
  )
}

function ActionCard() {
  const { animal } = useLoaderData<typeof loader>()
  const fetcher = useFetcher<typeof action>()

  return (
    <Card>
      <Card.Header>
        <Card.Title>Actions</Card.Title>
      </Card.Header>

      <Card.Content>
        <Dialog>
          <Dialog.Trigger asChild>
            <Action variant="danger">
              <Action.Icon href="icon-trash-solid" />
              Supprimer
            </Action>
          </Dialog.Trigger>

          <Dialog.Content variant="alert">
            <Dialog.Header>
              Supprimer la fiche de {getAnimalDisplayName(animal)} ?
            </Dialog.Header>

            <Dialog.Message>
              À utiliser pour une fiche créée par erreur. Toutes les
              informations et les photos seront supprimées, c’est définitif.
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
                  : "Il a quitté l’association ?"}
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
        </Dialog>
      </Card.Content>
    </Card>
  )
}

function DescriptionCard() {
  const { canEdit, animal } = useLoaderData<typeof loader>()
  const isDeceased = animal.status === Status.DECEASED

  const editLink: BaseLinkProps["to"] = {
    pathname: Routes.animals.id(animal.id).edit.profile.toString(),
    hash: ProfileActionFormData.keys.description,
  }

  return (
    <Card>
      <Card.Header>
        <Card.Title>Description</Card.Title>

        {canEdit && animal.description != null ? (
          <Action asChild variant="text">
            <BaseLink to={editLink}>Modifier</BaseLink>
          </Action>
        ) : null}
      </Card.Header>

      <Card.Content>
        {animal.description == null ? (
          <SimpleEmpty
            isCompact
            isPollenHidden={isDeceased}
            titleElementType="h3"
            title="Aucune description"
            message={
              isDeceased
                ? "Cette fiche n’a pas de description."
                : "Ajoutez une description pour faciliter son adoption."
            }
            action={
              canEdit ? (
                <Action asChild variant="secondary">
                  <BaseLink to={editLink}>Ajouter</BaseLink>
                </Action>
              ) : null
            }
          />
        ) : (
          <article>
            <Markdown components={ARTICLE_COMPONENTS}>
              {animal.description}
            </Markdown>
          </article>
        )}
      </Card.Content>
    </Card>
  )
}

function PicturesCard() {
  const { animal, canEdit } = useLoaderData<typeof loader>()
  const allPictures = [animal.avatar].concat(animal.pictures)

  return (
    <Card>
      <Card.Header>
        <Card.Title>Photos</Card.Title>

        {canEdit ? (
          <Action asChild variant="text">
            <BaseLink
              to={Routes.animals.id(animal.id).edit.pictures.toString()}
            >
              Modifier
            </BaseLink>
          </Action>
        ) : null}
      </Card.Header>

      <Card.Content>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(80px,1fr))] justify-center gap-2 md:grid-cols-[repeat(auto-fill,minmax(100px,1fr))] md:gap-5">
          {allPictures.map((pictureId, index) => (
            <BaseLink
              key={pictureId}
              to={Routes.animals
                .id(animal.id)
                .pictures.pictureId(pictureId)
                .toString()}
              className="flex aspect-4/3 rounded-2 transition-transform ease-in-out focus-ring-spaced focus-visible:focus-ring active:scale-95"
            >
              <DynamicImage
                imageId={pictureId}
                alt={`Photo ${index + 1} de ${getAnimalDisplayName(animal)}`}
                sizeMapping={{ md: "200px", default: "160px" }}
                fallbackSize="512"
                className="w-full rounded-2"
              />
            </BaseLink>
          ))}
        </div>
      </Card.Content>
    </Card>
  )
}
