import { cn } from "@animeaux/core"
import type { Prisma } from "@animeaux/prisma"
import { Status, UserGroup } from "@animeaux/prisma"
import { useOptimisticSearchParams } from "@animeaux/search-params-io"
import type { LoaderFunctionArgs, MetaFunction } from "@remix-run/node"
import { json } from "@remix-run/node"
import { useLoaderData } from "@remix-run/react"
import { promiseHash } from "remix-utils/promise"
import invariant from "tiny-invariant"

import { AnimalAppliedFilters } from "#i/animals/applied-filters.js"
import { AnimalFilters } from "#i/animals/filter-form.js"
import { AnimalItem } from "#i/animals/item.js"
import {
  canSeeFreeAnimalLocation,
  NOT_FREE_ANIMAL_WHERE,
} from "#i/animals/location.js"
import {
  AnimalSearchParams,
  AnimalSort,
  AnimalSortSearchParams,
  AnimalTab,
  AnimalTabSearchParams,
} from "#i/animals/search-params.js"
import {
  canSeeMyAnimalsTab,
  createAnimalTabSearchParams,
  getAnimalTab,
} from "#i/animals/tab.js"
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
import { assertPageExists } from "#i/core/pagination.server.js"
import { MoreMenu } from "#i/core/popovers/more-menu.js"
import { prisma } from "#i/core/prisma.server.js"
import { forbidden } from "#i/core/response.server.js"
import { PageSearchParams } from "#i/core/search-params.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import { applyAbsences } from "#i/foster-families/absences/absence.js"
import { getAvailabilitySelect } from "#i/foster-families/absences/db.server.js"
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

  const { where: searchWhere, orderBy } = await db.animal.createFindManyParams(
    animalSearchParams,
    animalSortSearchParams.sort,
    { tab: getAnimalTab(searchParams, currentUser), currentUser },
  )

  const canSeeFreeLocation = canSeeFreeAnimalLocation(currentUser)

  // Filtering by location must not reveal where free cats live.
  const where: Prisma.AnimalWhereInput =
    !canSeeFreeLocation && animalSearchParams.pickUpLocations.size > 0
      ? { AND: [searchWhere, NOT_FREE_ANIMAL_WHERE] }
      : searchWhere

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
            ...getAvailabilitySelect(),
            displayName: true,
            id: true,
          },
          orderBy: { displayName: "asc" },
        })
      : Promise.resolve(null),

    possiblePickUpLocations: prisma.animal.groupBy({
      by: ["pickUpLocation"],
      where: {
        pickUpLocation: { not: null },
        ...(canSeeFreeLocation ? {} : NOT_FREE_ANIMAL_WHERE),
      },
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
        hasPendingRequest: true,
        id: true,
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

  assertPageExists(request, pageCount)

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
    fosterFamilies: fosterFamilies?.map(applyAbsences) ?? null,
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
  return [{ title: getPageTitle("Animaux") }]
}

export default function Route() {
  const {
    totalCount,
    pageCount,
    animals,
    canCreate,
    canExport,
    currentUser,
    managers,
    fosterFamilies,
  } = useLoaderData<typeof loader>()
  const [searchParams] = useOptimisticSearchParams()
  const tab = getAnimalTab(searchParams, currentUser)
  const clearSearch = AnimalTabSearchParams.format({ tab })

  return (
    <PageLayout.Root>
      <PageLayout.Header.Root className="flex flex-wrap items-end gap-x-2 gap-y-3">
        <PageLayout.Header.Title className="mr-auto">
          Animaux
        </PageLayout.Header.Title>

        <nav
          aria-label="Animaux affichés"
          className="order-last scrollbars-none flex w-full gap-1 overflow-x-auto p-1 lg:order-0 lg:w-auto"
        >
          <TabLink tab={AnimalTab.ACTIVE}>En charge</TabLink>

          {canSeeMyAnimalsTab(currentUser) ? (
            <TabLink tab={AnimalTab.MINE}>Les miens</TabLink>
          ) : null}

          <TabLink tab={AnimalTab.ALL}>Toutes les fiches</TabLink>
        </nav>

        <div className="flex items-center gap-2 lg:pb-0.5">
          {canCreate ? (
            <Action asChild>
              <BaseLink to={Routes.animals.new.profile.toString()}>
                <Action.Icon href="icon-plus-solid" />
                Créer
              </BaseLink>
            </Action>
          ) : null}

          {canExport ? (
            <MoreMenu>
              <MoreMenu.LinkItem
                icon="icon-print-solid"
                to={{
                  pathname: Routes.downloads.animals.toString(),
                  search: searchParams.toString(),
                }}
              >
                Imprimer la liste
              </MoreMenu.LinkItem>
            </MoreMenu>
          ) : null}
        </div>
      </PageLayout.Header.Root>

      <PageLayout.Content className="flex flex-col gap-3 md:flex-row md:gap-4">
        <SortAndFiltersAction
          hasSort
          totalCount={totalCount}
          listLabel="Animaux"
          clearSearch={clearSearch}
          resultsLabel={`Voir ${getCountLabel(totalCount)}`}
        >
          <SortAndFilters />
        </SortAndFiltersAction>

        <section className="flex flex-col gap-3 md:min-w-0 md:flex-1 md:gap-4">
          <AnimalAppliedFilters
            currentUser={currentUser}
            managers={managers}
            fosterFamilies={fosterFamilies ?? []}
          />

          <Card>
            {animals.length > 0 ? (
              <p className="px-5 pt-5 pb-2 text-body-emphasis">
                {getCountLabel(totalCount)}
              </p>
            ) : null}

            <Card.Content hasListItems>
              {animals.length > 0 ? (
                <ul className="grid grid-cols-[repeat(auto-fill,minmax(135px,1fr))] items-start">
                  {animals.map((animal, index) => (
                    <li key={animal.id} className="flex">
                      <AnimalItem
                        animal={animal}
                        imageSizeMapping={{ default: "300px" }}
                        hasImagePlaceholder
                        listSearch={searchParams.toString()}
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
                  clearSearch={clearSearch}
                  filteredAction={
                    tab !== AnimalTab.ALL ? (
                      <Action asChild variant="secondary">
                        <BaseLink
                          to={{
                            search: createAnimalTabSearchParams(
                              searchParams,
                              AnimalTab.ALL,
                            ).toString(),
                          }}
                        >
                          Chercher dans toutes les fiches
                        </BaseLink>
                      </Action>
                    ) : null
                  }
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

        <aside className="hidden w-62.5 flex-none flex-col md:flex lg:w-87">
          <Card className="sticky top-[calc(20px+var(--header-height))] max-h-[calc(100vh-40px-var(--header-height))]">
            <Card.Header>
              <Card.Title>Trier et filtrer</Card.Title>

              <Action asChild variant="text">
                <BaseLink replace to={{ search: clearSearch }}>
                  Tout effacer
                </BaseLink>
              </Action>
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

function getCountLabel(totalCount: number) {
  return totalCount > 1 ? `${totalCount} animaux` : `${totalCount} animal`
}

function TabLink({
  tab,
  children,
}: {
  tab: AnimalTab
  children: React.ReactNode
}) {
  const { currentUser } = useLoaderData<typeof loader>()
  const [searchParams] = useOptimisticSearchParams()
  const isActive = getAnimalTab(searchParams, currentUser) === tab

  return (
    <BaseLink
      replace
      to={{ search: createAnimalTabSearchParams(searchParams, tab).toString() }}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "flex min-h-10 flex-none items-center rounded-full px-3 text-body-emphasis transition-colors ease-in-out focus-ring-spaced focus-visible:focus-ring",
        isActive ? "bg-charte-marine text-fond-blanc" : "hover:bg-doux-gris",
      )}
    >
      {children}
    </BaseLink>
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
