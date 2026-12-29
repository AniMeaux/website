import { formatAge, getShortLocation } from "@animeaux/core"
import { Status, UserGroup } from "@animeaux/prisma"
import { zu } from "@animeaux/zod-utils"
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/node"
import { json, redirect } from "@remix-run/node"
import { useLoaderData, useSearchParams } from "@remix-run/react"
import { DateTime } from "luxon"

import { HistoryCard } from "#i/activity/history/card.js"
import { getHistory } from "#i/activity/history/db.server.js"
import {
  getHistoryTabPath,
  isHistoryTab,
} from "#i/activity/history/search-params.js"
import { ActivityResource } from "#i/activity/resource.js"
import { AgreementItem } from "#i/animals/agreements.js"
import {
  getAnimalHealthTabPath,
  isAnimalHealthTab,
} from "#i/animals/health/tab.js"
import { ActionFormData as ProfileActionFormData } from "#i/animals/profile/form.js"
import { getAnimalDisplayName } from "#i/animals/profile/name.js"
import { NotAdoptableError } from "#i/animals/situation/db.server.js"
import { ANIMAL_DIET_SELECT } from "#i/animals/situation/diet.server.js"
import { ActionFormData as SituationActionFormData } from "#i/animals/situation/form.js"
import { getSpeciesLabels, SPECIES_ICON } from "#i/animals/species.js"
import {
  ANIMAL_WEIGHINGS_ARGS,
  InvalidWeighingError,
} from "#i/animals/weighings/db.server.js"
import type { WeighingErrors } from "#i/animals/weighings/form-data.js"
import { WeighingFormData } from "#i/animals/weighings/form-data.js"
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
import { Card } from "#i/core/layout/card.js"
import { PageLayout } from "#i/core/layout/page.js"
import { PageTabs } from "#i/core/layout/page-tabs.js"
import { getListPath } from "#i/core/list-search.js"
import { Routes } from "#i/core/navigation.js"
import { getPageTitle } from "#i/core/page-title.js"
import { prisma } from "#i/core/prisma.server.js"
import { badRequest, notFound } from "#i/core/response.server.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import { Icon } from "#i/generated/icon.js"
import { hasGroups } from "#i/users/groups.js"

import { ActionFormData } from "./action-form-data.js"
import { CopyAction } from "./copy-action.js"
import { HeaderCard } from "./header-card.js"
import { HealthCard } from "./health-card.js"
import { HealthTab } from "./health-tab.js"
import { SiteCard } from "./site-card.js"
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

  const canSeeWeighings = hasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
  ])

  const animalWithFosterFamily = await prisma.animal.findUnique({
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
      freeCity: true,
      freeComment: true,
      gender: true,
      hasPendingRequest: true,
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
            weighings: canSeeWeighings ? ANIMAL_WEIGHINGS_ARGS : false,
            diagnosis: true,
            diagnosisDate: true,
            diagnosisVeterinarian: true,
            diet: { select: ANIMAL_DIET_SELECT },
            iCadNumber: true,
            isSterilizationMandatory: true,
            isSterilized: true,
            isVaccinationMandatory: true,
            lastDewormingDate: true,
            lastDewormingProduct: true,
            lastFleaTreatmentDate: true,
            lastFleaTreatmentProduct: true,
            lastVaccinationDate: true,
            nextVaccinationDate: true,
            screeningFelvDate: true,
            screeningFivDate: true,
            sterilizationDate: true,
          }
        : {}),
    },
  })

  assertIsDefined(animalWithFosterFamily)

  const { fosterFamily, ...animal } = animalWithFosterFamily

  const canEdit = hasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
  ])

  const canSeeFosterFamilyDetails = hasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
  ])

  const canSeeManagerDetails = hasGroups(currentUser, [UserGroup.ADMIN])
  const canLikeName = hasGroups(currentUser, [UserGroup.ADMIN])

  const canSeeHistoryTab = hasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
  ])

  const { searchParams } = new URL(request.url)

  return json({
    animal: {
      ...animal,

      // Volunteers can only know the city.
      fosterFamily: isCurrentUserAnimalAdmin ? fosterFamily : null,
      fosterLocation:
        fosterFamily == null ? null : getShortLocation(fosterFamily),
    },
    isNameLiked: canLikeName
      ? await db.animal.likedName.isLiked(animal.name)
      : false,
    canEdit,
    canLikeName,
    canSeeFosterFamilyDetails,
    canSeeHealthTab: isCurrentUserAnimalAdmin,
    canSeeManagerDetails,
    canSeeHistoryTab,
    history:
      canSeeHistoryTab && isHistoryTab(searchParams)
        ? await getHistory({
            resource: ActivityResource.Enum.ANIMAL,
            resourceId: animal.id,
            searchParams,
          })
        : null,
  })
}

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  const animal = data?.animal
  if (animal == null) {
    return [{ title: getPageTitle(getErrorTitle(404)) }]
  }

  return [{ title: getPageTitle(getAnimalDisplayName(animal)) }]
}

export type action = typeof action

type ActionData = { productError?: string; weighingErrors?: WeighingErrors }

export async function action({ request, params }: ActionFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { id: true, groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
  ])

  const paramsResult = ParamsSchema.safeParse(params)
  if (!paramsResult.success) {
    throw notFound()
  }

  const { id } = paramsResult.data
  const rawFormData = await request.formData()

  if (request.method.toUpperCase() === "DELETE") {
    await catchNotFound(() => db.animal.delete(id, currentUser))

    // We are forced to redirect to avoid re-calling the loader with a
    // non-existing aniaml.
    throw redirect(getListPath(Routes.animals.toString(), rawFormData))
  }

  const formData = ActionFormData.safeParse(rawFormData)
  if (!formData.success) {
    throw badRequest()
  }

  switch (formData.data.action) {
    case "ADD_WEIGHING":
    case "UPDATE_WEIGHING": {
      const { action, weighingId } = formData.data
      const weighing = WeighingFormData.safeParse(rawFormData)

      if (!weighing.success) {
        return json<ActionData>(
          { weighingErrors: weighing.error.flatten().fieldErrors },
          { status: 400 },
        )
      }

      try {
        if (action === "ADD_WEIGHING") {
          await catchNotFound(() =>
            db.animal.weighing.create(id, weighing.data, currentUser),
          )
        } else {
          await catchNotFound(() =>
            db.animal.weighing.update(
              id,
              getWeighingId(weighingId),
              weighing.data,
              currentUser,
            ),
          )
        }
      } catch (error) {
        if (error instanceof InvalidWeighingError) {
          return json<ActionData>(
            { weighingErrors: { [error.key]: [error.message] } },
            { status: 400 },
          )
        }

        throw error
      }
      break
    }

    case "DELETE_WEIGHING": {
      const weighingId = getWeighingId(formData.data.weighingId)
      await catchNotFound(() =>
        db.animal.weighing.delete(id, weighingId, currentUser),
      )
      break
    }

    case "GIVE_DEWORMING":
    case "GIVE_FLEA_TREATMENT": {
      const { action, product } = formData.data

      if (product == null || product === "") {
        return json<ActionData>(
          { productError: "Veuillez entrer un produit" },
          { status: 400 },
        )
      }

      if (product.length > 255) {
        return json<ActionData>(
          { productError: "Veuillez entrer 255 caractères maximum" },
          { status: 400 },
        )
      }

      await catchNotFound(() =>
        db.animal.health.setTreatmentGivenToday(
          id,
          action === "GIVE_DEWORMING" ? "DEWORMING" : "FLEA_TREATMENT",
          product,
          currentUser,
        ),
      )
      break
    }

    case "LIKE_NAME": {
      assertCurrentUserHasGroups(currentUser, [UserGroup.ADMIN])

      const { isEnabled } = formData.data
      await catchNotFound(() => db.animal.likedName.setIsLiked(id, isEnabled))
      break
    }

    case "PENDING_REQUEST": {
      const { isEnabled } = formData.data
      await catchNotFound(() =>
        db.animal.situation.setHasPendingRequest(id, isEnabled, currentUser),
      )
      break
    }

    default: {
      throw new Error(formData.data.action satisfies never)
    }
  }

  return json<ActionData>({})
}

function getWeighingId(weighingId: undefined | string) {
  if (weighingId == null) {
    throw badRequest()
  }

  return weighingId
}

async function catchNotFound(callback: () => Promise<void>) {
  try {
    await callback()
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw notFound()
    }

    // The status changed since the page was loaded.
    if (error instanceof NotAdoptableError) {
      throw badRequest()
    }

    throw error
  }
}

export function ErrorBoundary() {
  return <ErrorPage />
}

export default function Route() {
  const { animal, canSeeHealthTab, canSeeHistoryTab, history } =
    useLoaderData<typeof loader>()
  const [searchParams] = useSearchParams()
  const isHealthTab = canSeeHealthTab && isAnimalHealthTab(searchParams)

  return (
    <PageLayout.Root>
      <PageLayout.Content className="flex flex-col gap-3 md:gap-5">
        <HeaderCard />

        {canSeeHealthTab ? (
          <PageTabs>
            <PageTabs.Link
              isActive={!isHealthTab && history == null}
              to={Routes.animals.id(animal.id).toString()}
            >
              Résumé
            </PageTabs.Link>

            <PageTabs.Link
              isActive={isHealthTab}
              to={getAnimalHealthTabPath(animal.id)}
            >
              Santé
            </PageTabs.Link>

            {canSeeHistoryTab ? (
              <PageTabs.Link
                isActive={history != null}
                to={getHistoryTabPath(Routes.animals.id(animal.id).toString())}
              >
                Historique
              </PageTabs.Link>
            ) : null}
          </PageTabs>
        ) : null}

        {history != null ? (
          <HistoryCard
            history={history}
            resource={ActivityResource.Enum.ANIMAL}
          />
        ) : isHealthTab ? (
          <HealthTab />
        ) : (
          <SummaryTab />
        )}
      </PageLayout.Content>
    </PageLayout.Root>
  )
}

function SummaryTab() {
  return (
    <>
      <section className="grid grid-cols-1 gap-3 md:hidden">
        <ProfileCard />
        <SituationCard />
        <HealthCard />
        <AgreementsCard />
        <SiteCard />
        <CommentsCard />
        <DescriptionCard />
        <PicturesCard />
      </section>

      <section className="hidden md:grid md:grid-cols-[minmax(0px,2fr)_minmax(250px,1fr)] md:items-start md:gap-5">
        <section className="md:flex md:flex-col md:gap-5">
          <DescriptionCard />
          <CommentsCard />
          <PicturesCard />
        </section>

        <aside className="md:flex md:flex-col md:gap-5">
          <ProfileCard />
          <SituationCard />
          <HealthCard />
          <AgreementsCard />
          <SiteCard />
        </aside>
      </section>
    </>
  )
}

function ProfileCard() {
  const { canEdit, animal } = useLoaderData<typeof loader>()

  return (
    <Card>
      <Card.Header>
        <Card.Title>Profil</Card.Title>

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

        {animal.description != null ? (
          <CopyAction text={animal.description} />
        ) : null}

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
