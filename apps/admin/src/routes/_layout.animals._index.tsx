import { Status, UserGroup } from "@animeaux/prisma"
import { useOptimisticSearchParams } from "@animeaux/search-params-io"
import type { LoaderFunctionArgs, MetaFunction } from "@remix-run/node"
import { json } from "@remix-run/node"
import { useLoaderData } from "@remix-run/react"
import { promiseHash } from "remix-utils/promise"
import invariant from "tiny-invariant"

import { AnimalFilters } from "#i/animals/filter-form.js"
import { AnimalItem } from "#i/animals/item.js"
import {
  AnimalSearchParams,
  AnimalSort,
  AnimalSortSearchParams,
} from "#i/animals/search-params.js"
import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { Paginator } from "#i/core/controllers/paginator.js"
import { SortAndFiltersAction } from "#i/core/controllers/sort-and-filters-action.js"
import { SearchEmpty } from "#i/core/data-display/search-empty.js"
import { db } from "#i/core/db.server.js"
import { Card } from "#i/core/layout/card.js"
import { PageLayout } from "#i/core/layout/page.js"
import { Routes } from "#i/core/navigation.js"
import { getPageTitle } from "#i/core/page-title.js"
import { prisma } from "#i/core/prisma.server.js"
import { forbidden } from "#i/core/response.server.js"
import { PageSearchParams } from "#i/core/search-params.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import { hasGroups } from "#i/users/groups.js"

// Multiple of 6, 5, 4 and 3 to be nicely displayed.
const ANIMAL_COUNT_PER_PAGE = 60

export async function loader({ request }: LoaderFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { id: true, groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
    UserGroup.VETERINARIAN,
    UserGroup.VOLUNTEER,
  ])

  const showFosterFamilies = hasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
  ])

  const isCurrentUserAnimalAdmin = hasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
    UserGroup.VETERINARIAN,
  ])

  const searchParams = new URL(request.url).searchParams
  const pageSearchParams = PageSearchParams.parse(searchParams)
  const animalSortSearchParams = AnimalSortSearchParams.parse(searchParams)
  const animalSearchParams = AnimalSearchParams.parse(searchParams)

  if (
    !isCurrentUserAnimalAdmin &&
    (animalSortSearchParams.sort === AnimalSort.VACCINATION ||
      animalSearchParams.sterilizations.size > 0 ||
      animalSearchParams.vaccinations.size > 0 ||
      animalSearchParams.nextVaccinationDateStart != null ||
      animalSearchParams.nextVaccinationDateEnd != null ||
      animalSearchParams.diagnosis.size > 0)
  ) {
    throw forbidden()
  }

  if (!showFosterFamilies && animalSearchParams.fosterFamiliesId.size > 0) {
    throw forbidden()
  }

  const { where, orderBy } = await db.animal.createFindManyParams(
    animalSearchParams,
    animalSortSearchParams.sort,
  )

  const {
    managers,
    fosterFamilies,
    possiblePickUpLocations,
    totalCount,
    animals,
  } = await promiseHash({
    managers: prisma.user.findMany({
      where: {
        isDisabled: false,
        groups: { has: UserGroup.ANIMAL_MANAGER },
      },
      select: { id: true, displayName: true, groups: true },
      orderBy: { displayName: "asc" },
    }),

    fosterFamilies: showFosterFamilies
      ? prisma.fosterFamily.findMany({
          where: {
            fosterAnimals: {
              // There is at least one foster animal.
              // https://www.prisma.io/docs/reference/api-reference/prisma-client-reference#some
              some: {},
            },
          },
          select: {
            availability: true,
            displayName: true,
            id: true,
            isArchived: true,
            isBanned: true,
          },
          orderBy: { displayName: "asc" },
        })
      : Promise.resolve(null),

    possiblePickUpLocations: prisma.animal.groupBy({
      by: ["pickUpLocation"],
      where: { pickUpLocation: { not: null } },
      _count: { pickUpLocation: true },
      orderBy: { pickUpLocation: "asc" },
    }),

    totalCount: prisma.animal.count({ where }),

    animals: prisma.animal.findMany({
      skip: pageSearchParams.page * ANIMAL_COUNT_PER_PAGE,
      take: ANIMAL_COUNT_PER_PAGE,
      orderBy,
      where,
      select: {
        alias: true,
        avatar: true,
        birthdate: true,
        gender: true,
        id: true,
        manager: { select: { displayName: true } },
        name: true,
        species: true,
        status: true,

        ...(isCurrentUserAnimalAdmin
          ? {
              isSterilizationMandatory: true,
              isSterilized: true,
              nextVaccinationDate: true,
            }
          : {}),
      },
    }),
  })

  const pageCount = Math.ceil(totalCount / ANIMAL_COUNT_PER_PAGE)

  const canCreate = hasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
  ])

  const canExport = hasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
  ])

  return json({
    totalCount,
    pageCount,
    animals,
    managers,
    fosterFamilies,
    possiblePickUpLocations: possiblePickUpLocations.map((group) => {
      invariant(group.pickUpLocation != null, "pickUpLocation should exists")
      return group.pickUpLocation
    }),
    currentUser,
    canCreate,
    canExport,
  })
}

export const meta: MetaFunction = () => {
  return [{ title: getPageTitle("Tous les animaux") }]
}

export default function Route() {
  const { totalCount, pageCount, animals, canCreate, canExport } =
    useLoaderData<typeof loader>()
  const [searchParams] = useOptimisticSearchParams()

  return (
    <PageLayout.Root>
      <PageLayout.Content className="flex flex-col gap-3 md:flex-row md:gap-5">
        <SortAndFiltersAction hasSort totalCount={totalCount}>
          <SortAndFilters />
        </SortAndFiltersAction>

        <section className="flex flex-col md:min-w-0 md:flex-2 md:shrink-2">
          <Card>
            <Card.Header>
              <Card.Title>
                {totalCount} {totalCount > 1 ? "animaux" : "animal"}
              </Card.Title>

              {canExport ? (
                <Action asChild variant="text" color="gray">
                  <BaseLink
                    to={{
                      pathname: Routes.downloads.animals.toString(),
                      search: searchParams.toString(),
                    }}
                  >
                    <Action.Icon href="icon-print-solid" />
                    Imprimer
                  </BaseLink>
                </Action>
              ) : null}

              {canCreate ? (
                <Action asChild>
                  <BaseLink to={Routes.animals.new.profile.toString()}>
                    <Action.Icon href="icon-plus-solid" />
                    Créer
                  </BaseLink>
                </Action>
              ) : null}
            </Card.Header>

            <Card.Content hasListItems>
              {animals.length > 0 ? (
                <ul className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] items-start md:grid-cols-[repeat(auto-fill,minmax(170px,1fr))]">
                  {animals.map((animal, index) => (
                    <li key={animal.id} className="flex">
                      <AnimalItem
                        animal={animal}
                        imageSizeMapping={{ default: "300px" }}
                        imageLoading={index < 15 ? "eager" : "lazy"}
                        className="w-full"
                      />
                    </li>
                  ))}
                </ul>
              ) : (
                <SearchEmpty
                  isPollenHidden={AnimalSearchParams.parse(
                    searchParams,
                  ).statuses.has(Status.DECEASED)}
                  isFiltered={!AnimalSearchParams.isEmpty(searchParams)}
                  title="Aucun animal trouvé"
                  message="Les animaux de l’association s’afficheront ici."
                  action={
                    canCreate ? (
                      <Action asChild variant="secondary">
                        <BaseLink to={Routes.animals.new.profile.toString()}>
                          Créer un animal
                        </BaseLink>
                      </Action>
                    ) : null
                  }
                />
              )}
            </Card.Content>

            {pageCount > 1 ? (
              <Card.Footer>
                <Paginator pageCount={pageCount} />
              </Card.Footer>
            ) : null}
          </Card>
        </section>

        <aside className="hidden max-w-75 min-w-62.5 flex-1 flex-col md:flex">
          <Card className="sticky top-[calc(20px+var(--header-height))] max-h-[calc(100vh-40px-var(--header-height))]">
            <Card.Header>
              <Card.Title>Trier et filtrer</Card.Title>
            </Card.Header>

            <Card.Content hasVerticalScroll>
              <SortAndFilters />
            </Card.Content>
          </Card>
        </aside>
      </PageLayout.Content>
    </PageLayout.Root>
  )
}

function SortAndFilters() {
  const { currentUser, managers, fosterFamilies, possiblePickUpLocations } =
    useLoaderData<typeof loader>()

  return (
    <AnimalFilters
      currentUser={currentUser}
      managers={managers}
      fosterFamilies={fosterFamilies ?? []}
      possiblePickUpLocations={possiblePickUpLocations}
    />
  )
}
