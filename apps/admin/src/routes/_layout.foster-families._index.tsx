import { cn } from "@animeaux/core"
import { UserGroup } from "@animeaux/prisma"
import { useOptimisticSearchParams } from "@animeaux/search-params-io"
import type { LoaderFunctionArgs, MetaFunction } from "@remix-run/node"
import { json } from "@remix-run/node"
import { useLoaderData } from "@remix-run/react"
import { promiseHash } from "remix-utils/promise"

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
import { prisma } from "#i/core/prisma.server.js"
import { PageSearchParams } from "#i/core/search-params.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import { FosterFamilyFilters } from "#i/foster-families/filter-form.js"
import { FosterFamilyList } from "#i/foster-families/list.js"
import {
  FosterFamilySearchParams,
  FosterFamilyTab,
  FosterFamilyTabSearchParams,
} from "#i/foster-families/search-params.js"
import { createFosterFamilyTabSearchParams } from "#i/foster-families/tab.js"

const FOSTER_FAMILY_COUNT_PER_PAGE = 20
const FOSTER_ANIMAL_AVATAR_COUNT = 3

export async function loader({ request }: LoaderFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
  ])

  const searchParams = new URL(request.url).searchParams
  const pageSearchParams = PageSearchParams.parse(searchParams)
  const fosterFamilySearchParams = FosterFamilySearchParams.parse(searchParams)

  const { where, orderBy } = await db.fosterFamily.createFindManyParams(
    fosterFamilySearchParams,
    FosterFamilyTabSearchParams.parse(searchParams),
  )

  const { possibleCities, totalCount, fosterFamilies } = await promiseHash({
    possibleCities: prisma.fosterFamily.groupBy({
      by: ["city"],
      _count: { city: true },
      orderBy: { city: "asc" },
    }),

    totalCount: prisma.fosterFamily.count({ where }),

    fosterFamilies: prisma.fosterFamily.findMany({
      skip: pageSearchParams.page * FOSTER_FAMILY_COUNT_PER_PAGE,
      take: FOSTER_FAMILY_COUNT_PER_PAGE,
      orderBy,
      where,
      select: {
        _count: { select: { fosterAnimals: true } },
        availability: true,
        availabilityExpirationDate: true,
        city: true,
        displayName: true,
        emergencies: true,
        fosterAnimals: {
          orderBy: { name: "asc" },
          select: { avatar: true, name: true, id: true },
          take: FOSTER_ANIMAL_AVATAR_COUNT,
        },
        hasFamilyAnimals: true,
        id: true,
        isArchived: true,
        isBanned: true,
        speciesToHost: true,
        zipCode: true,
      },
    }),
  })

  const pageCount = Math.ceil(totalCount / FOSTER_FAMILY_COUNT_PER_PAGE)

  assertPageExists(request, pageCount)

  const catAndDogCounts = await db.fosterFamily.getCatAndDogCounts(
    fosterFamilies.map((fosterFamily) => fosterFamily.id),
  )

  return json({
    totalCount,
    pageCount,
    fosterFamilies: fosterFamilies.map((fosterFamily) => ({
      ...fosterFamily,
      catAndDogCount: catAndDogCounts.get(fosterFamily.id) ?? {
        fostered: 0,
        owned: 0,
      },
    })),
    possibleCities: possibleCities.map((group) => group.city),
  })
}

export const meta: MetaFunction = () => {
  return [{ title: getPageTitle("Familles d’accueil") }]
}

export default function Route() {
  const { totalCount, pageCount, fosterFamilies, possibleCities } =
    useLoaderData<typeof loader>()
  const [searchParams] = useOptimisticSearchParams()
  const { tab } = FosterFamilyTabSearchParams.parse(searchParams)
  const clearSearch = FosterFamilyTabSearchParams.format({ tab })

  return (
    <PageLayout.Root>
      <PageLayout.Header.Root className="flex flex-wrap items-end gap-x-2 gap-y-3">
        <div className="mr-auto flex flex-col">
          <PageLayout.Header.Title>Familles d’accueil</PageLayout.Header.Title>
          <p className="text-texte-secondaire">{getCountLabel(totalCount)}</p>
        </div>

        <nav
          aria-label="Familles d’accueil affichées"
          className="order-last scrollbars-none flex w-full gap-1 overflow-x-auto p-1 lg:order-0 lg:w-auto"
        >
          <TabLink tab={FosterFamilyTab.AVAILABLE}>Disponibles</TabLink>
          <TabLink tab={FosterFamilyTab.ALL}>Toutes</TabLink>
        </nav>

        <div className="flex items-center gap-2 lg:pb-0.5">
          <Action asChild>
            <BaseLink to={Routes.fosterFamilies.new.toString()}>
              <Action.Icon href="icon-plus-solid" />
              Créer
            </BaseLink>
          </Action>
        </div>
      </PageLayout.Header.Root>

      <PageLayout.Content className="flex flex-col gap-3 md:flex-row md:gap-4">
        <SortAndFiltersAction
          totalCount={totalCount}
          listLabel="Familles d’accueil"
          clearSearch={clearSearch}
          resultsLabel={`Voir ${getCountLabel(totalCount)}`}
        >
          <FosterFamilyFilters possibleCities={possibleCities} />
        </SortAndFiltersAction>

        <section className="flex flex-col md:min-w-0 md:flex-1">
          <Card>
            <Card.Content>
              {fosterFamilies.length > 0 ? (
                <FosterFamilyList
                  fosterFamilies={fosterFamilies}
                  listSearch={searchParams.toString()}
                />
              ) : (
                <SearchEmpty
                  isFiltered={!FosterFamilySearchParams.isEmpty(searchParams)}
                  clearSearch={clearSearch}
                  filteredAction={
                    tab !== FosterFamilyTab.ALL ? <SearchInAllAction /> : null
                  }
                  title="Aucune FA trouvée"
                  message={
                    tab === FosterFamilyTab.ALL
                      ? "Les familles d’accueil s’afficheront ici."
                      : "Les familles d’accueil disponibles s’afficheront ici."
                  }
                  action={
                    tab === FosterFamilyTab.ALL ? (
                      <Action asChild variant="secondary">
                        <BaseLink to={Routes.fosterFamilies.new.toString()}>
                          Créer une famille d’accueil
                        </BaseLink>
                      </Action>
                    ) : (
                      <SearchInAllAction />
                    )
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
              <Card.Title>Filtrer</Card.Title>

              <Action asChild variant="text">
                <BaseLink replace to={{ search: clearSearch }}>
                  Tout effacer
                </BaseLink>
              </Action>
            </Card.Header>

            <Card.Content hasVerticalScroll>
              <FosterFamilyFilters possibleCities={possibleCities} />
            </Card.Content>
          </Card>
        </aside>
      </PageLayout.Content>
    </PageLayout.Root>
  )
}

function getCountLabel(totalCount: number) {
  return totalCount > 1 ? `${totalCount} familles` : `${totalCount} famille`
}

function TabLink({
  tab,
  children,
}: {
  tab: FosterFamilyTab
  children: React.ReactNode
}) {
  const [searchParams] = useOptimisticSearchParams()
  const isActive = FosterFamilyTabSearchParams.parse(searchParams).tab === tab

  return (
    <BaseLink
      replace
      to={{
        search: createFosterFamilyTabSearchParams(searchParams, tab).toString(),
      }}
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

function SearchInAllAction() {
  const [searchParams] = useOptimisticSearchParams()

  return (
    <Action asChild variant="secondary">
      <BaseLink
        to={{
          search: createFosterFamilyTabSearchParams(
            searchParams,
            FosterFamilyTab.ALL,
          ).toString(),
        }}
      >
        Chercher dans toutes les FA
      </BaseLink>
    </Action>
  )
}
