import { cn, getShortLocation } from "@animeaux/core"
import { UserGroup } from "@animeaux/prisma"
import { useOptimisticSearchParams } from "@animeaux/search-params-io"
import type {
  LoaderFunctionArgs,
  MetaFunction,
  SerializeFrom,
} from "@remix-run/node"
import { json } from "@remix-run/node"
import { useLoaderData } from "@remix-run/react"
import { promiseHash } from "remix-utils/promise"

import { AnimalAvatar } from "#i/animals/avatar.js"
import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { Paginator } from "#i/core/controllers/paginator.js"
import { SortAndFiltersAction } from "#i/core/controllers/sort-and-filters-action.js"
import { Avatar } from "#i/core/data-display/avatar.js"
import { SimpleEmpty } from "#i/core/data-display/empty.js"
import { db } from "#i/core/db.server.js"
import { Card } from "#i/core/layout/card.js"
import { PageLayout } from "#i/core/layout/page.js"
import { Routes } from "#i/core/navigation.js"
import { getPageTitle } from "#i/core/page-title.js"
import { prisma } from "#i/core/prisma.server.js"
import { PageSearchParams } from "#i/core/search-params.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import {
  AVAILABILITY_TRANSLATION,
  FosterFamilyStatus,
} from "#i/foster-families/availability.js"
import { FosterFamilyAvatar } from "#i/foster-families/avatar.js"
import { FosterFamilyFilters } from "#i/foster-families/filter-form.js"
import { FosterFamilySearchParams } from "#i/foster-families/search-params.js"

const FOSTER_FAMILY_COUNT_PER_PAGE = 20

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
        availability: true,
        city: true,
        displayName: true,
        fosterAnimals: { select: { avatar: true, name: true, id: true } },
        id: true,
        isArchived: true,
        isBanned: true,
        zipCode: true,
      },
    }),
  })

  const pageCount = Math.ceil(totalCount / FOSTER_FAMILY_COUNT_PER_PAGE)

  return json({
    totalCount,
    pageCount,
    fosterFamilies,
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

  return (
    <PageLayout.Root>
      <PageLayout.Content className="flex flex-col gap-3 md:gap-5">
        <SortAndFiltersAction totalCount={totalCount}>
          <FosterFamilyFilters possibleCities={possibleCities} />
        </SortAndFiltersAction>

        <section className="flex flex-col gap-3 md:flex-row md:gap-5">
          <section className="flex flex-col md:min-w-0 md:flex-2 md:shrink-2">
            <Card>
              <Card.Header>
                <Card.Title>
                  {totalCount}{" "}
                  {totalCount > 1 ? "familles d’accueil" : "famille d’accueil"}
                </Card.Title>

                <Action asChild>
                  <BaseLink to={Routes.fosterFamilies.new.toString()}>
                    <Action.Icon href="icon-plus-solid" />
                    Créer
                  </BaseLink>
                </Action>
              </Card.Header>

              <Card.Content hasListItems>
                {fosterFamilies.length > 0 ? (
                  <ul className="grid grid-cols-1">
                    {fosterFamilies.map((fosterFamily) => (
                      <li
                        key={fosterFamily.id}
                        className="flex border-t border-bordure-ligne first:border-t-0"
                      >
                        <FosterFamilyItem
                          fosterFamily={fosterFamily}
                          className="w-full"
                        />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <SimpleEmpty
                    isCompact
                    icon="🏡"
                    iconAlt="Maison avec jardin"
                    title="Aucune famille d’accueil trouvée"
                    message="Nous n’avons pas trouvé ce que vous cherchiez. Essayez à nouveau de rechercher."
                    titleElementType="h3"
                    action={
                      !FosterFamilySearchParams.isEmpty(searchParams) ? (
                        <Action asChild variant="secondary">
                          <BaseLink to={{ search: "" }}>
                            Effacer les filtres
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
                <Card.Title>Filtrer</Card.Title>
              </Card.Header>

              <Card.Content hasVerticalScroll>
                <FosterFamilyFilters possibleCities={possibleCities} />
              </Card.Content>
            </Card>
          </aside>
        </section>
      </PageLayout.Content>
    </PageLayout.Root>
  )
}

function FosterFamilyItem({
  fosterFamily,
  className,
}: {
  fosterFamily: SerializeFrom<typeof loader>["fosterFamilies"][number]
  className?: string
}) {
  const fosterAnimalsAvatars = fosterFamily.fosterAnimals.map((animal) => (
    <AnimalAvatar
      key={animal.id}
      size="sm"
      animal={animal}
      className={ANIMAL_AVATAR_CLASS_NAME}
    />
  ))

  if (fosterAnimalsAvatars.length > MAX_ANIMAL_AVATAR_COUNT) {
    const restCount =
      fosterAnimalsAvatars.length - (MAX_ANIMAL_AVATAR_COUNT - 1)

    fosterAnimalsAvatars.splice(
      MAX_ANIMAL_AVATAR_COUNT - 1,
      restCount,
      <Avatar
        key="ellipsis"
        color="gray-light"
        size="sm"
        className={ANIMAL_AVATAR_CLASS_NAME}
      >
        <span className="text-caption-emphasis">+{restCount}</span>
      </Avatar>,
    )
  }

  return (
    <BaseLink
      to={Routes.fosterFamilies.id(fosterFamily.id).toString()}
      className={cn(
        className,
        "grid grid-flow-col grid-cols-auto-fr items-start gap-2 bg-fond-blanc px-1 py-2 inherit-bg-fond-blanc hover:bg-charte-creme hover:inherit-bg-charte-creme focus-visible:z-10 focus-visible:focus-ring md:gap-5 md:px-3",
      )}
    >
      <FosterFamilyAvatar
        size="sm"
        availability={fosterFamily.availability}
        title={`Disponibilité : ${AVAILABILITY_TRANSLATION[fosterFamily.availability]}`}
      />

      <span className="flex flex-col md:flex-row md:gap-5">
        <span className="text-body-emphasis">{fosterFamily.displayName}</span>
        <span className="text-texte-secondaire">
          {getShortLocation(fosterFamily)}
        </span>
      </span>

      {/* The colour of the avatar already tells the availability. */}
      {fosterFamily.isBanned || fosterFamily.isArchived ? (
        <FosterFamilyStatus fosterFamily={fosterFamily} />
      ) : null}

      {fosterAnimalsAvatars.length > 0 ? (
        <span className="flex self-center">{fosterAnimalsAvatars}</span>
      ) : null}
    </BaseLink>
  )
}

const MAX_ANIMAL_AVATAR_COUNT = 5

const ANIMAL_AVATAR_CLASS_NAME = cn(
  "-ml-1 flex-none ring-2 ring-inherit-bg first:ml-0",
)
