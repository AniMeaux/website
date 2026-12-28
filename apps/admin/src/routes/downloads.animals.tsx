import { cn } from "@animeaux/core"
import { Gender, UserGroup } from "@animeaux/prisma"
import { fromPrismaPromise } from "@animeaux/prisma/server"
import type {
  LoaderFunctionArgs,
  MetaFunction,
  SerializeFrom,
} from "@remix-run/node"
import { defer } from "@remix-run/node"
import { Await, useLoaderData } from "@remix-run/react"
import { chunk } from "es-toolkit/array"
import { Suspense } from "react"

import { GENDER_ICON } from "#i/animals/gender.js"
import {
  AnimalSearchParams,
  AnimalSortSearchParams,
} from "#i/animals/search-params.js"
import { getAnimalTab } from "#i/animals/tab.js"
import { Action } from "#i/core/actions.js"
import { BlockHelper } from "#i/core/data-display/helper.js"
import type {
  DynamicImageProps,
  ImageSize,
} from "#i/core/data-display/image.js"
import { BaseImage, createCloudinaryUrl } from "#i/core/data-display/image.js"
import { db } from "#i/core/db.server.js"
import type { RouteHandle } from "#i/core/handles.js"
import { Pollen } from "#i/core/illustrations/pollen.js"
import { useCurrentUserForMonitoring } from "#i/core/monitoring.js"
import { getPageTitle } from "#i/core/page-title.js"
import { prisma } from "#i/core/prisma.server.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import { Icon } from "#i/generated/icon.js"

export const handle: RouteHandle = {
  htmlBackgroundColor: cn("bg-charte-creme print:bg-fond-blanc"),
}

const MAX_ITEM_PER_PAGES = 35
const MAX_PAGES = 5
const MAX_ANIMAL_COUNT = MAX_ITEM_PER_PAGES * MAX_PAGES

export async function loader({ request }: LoaderFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { displayName: true, email: true, groups: true, id: true },
  })

  assertCurrentUserHasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
  ])

  const url = new URL(request.url)
  const animalSortSearchParams = AnimalSortSearchParams.parse(url.searchParams)
  const animalSearchParams = AnimalSearchParams.parse(url.searchParams)

  const { where, orderBy } = await db.animal.createFindManyParams(
    animalSearchParams,
    animalSortSearchParams.sort,
    { tab: getAnimalTab(url.searchParams, currentUser), currentUser },
  )

  const totalCount = prisma.animal.count({ where })
  const animals = prisma.animal.findMany({
    orderBy,
    where,
    take: MAX_ANIMAL_COUNT,
    select: {
      avatar: true,
      gender: true,
      id: true,
      name: true,
    },
  })

  return defer({
    currentUser,
    totalCount: await totalCount,
    animals: fromPrismaPromise(animals),
  })
}

export const meta: MetaFunction = () => {
  return [{ title: getPageTitle("Exports d’animaux") }]
}

export default function Route() {
  const { currentUser, animals, totalCount } = useLoaderData<typeof loader>()

  useCurrentUserForMonitoring(currentUser)

  return (
    <main className="grid grid-cols-1 gap-2 py-2 md:gap-5 md:py-5 print:gap-0 print:py-0 print:md:gap-0 print:md:py-0">
      {totalCount > MAX_ANIMAL_COUNT ? (
        <div className="grid grid-cols-1 px-3 md:px-5 print:hidden">
          <BlockHelper variant="warning">
            Pour des raisons de performance, seulement {MAX_ANIMAL_COUNT}{" "}
            animaux sur {totalCount} sont affichés.
          </BlockHelper>
        </div>
      ) : null}

      <div className="grid grid-cols-1 justify-items-end px-3 md:px-5 print:hidden">
        <Action onClick={() => window.print()}>
          <Action.Icon href="icon-print-solid" />
          Imprimer
        </Action>
      </div>

      <Suspense
        fallback={
          <PageSection>
            <CardList>
              <li>
                <div
                  role="status"
                  className="flex flex-col items-center gap-2 text-body-emphasis"
                >
                  <Pollen isFlying className="h-27.5" />
                  Chargement…
                </div>
              </li>
            </CardList>
          </PageSection>
        }
      >
        <Await resolve={animals}>
          {(animals) =>
            chunk(
              animals,
              Math.ceil(
                animals.length / Math.ceil(animals.length / MAX_ITEM_PER_PAGES),
              ),
            ).map((animals, index) => <Page key={index} animals={animals} />)
          }
        </Await>
      </Suspense>
    </main>
  )
}

function Page({
  animals,
}: {
  animals: Awaited<SerializeFrom<typeof loader>["animals"]>
}) {
  let itemWidth = 400
  let fallbackSize: ImageSize = "512"

  if (animals.length >= 31) {
    itemWidth = 136
    fallbackSize = "256"
  } else if (animals.length >= 25) {
    itemWidth = 145
    fallbackSize = "256"
  } else if (animals.length >= 21) {
    itemWidth = 163
    fallbackSize = "256"
  } else if (animals.length >= 16) {
    itemWidth = 197
    fallbackSize = "256"
  } else if (animals.length >= 13) {
    itemWidth = 199
    fallbackSize = "256"
  } else if (animals.length >= 10) {
    itemWidth = 254
  } else if (animals.length >= 7) {
    itemWidth = 282
  } else if (animals.length >= 5) {
    itemWidth = 346
  }

  return (
    <PageSection>
      <CardList>
        {animals.map((animal) => (
          <AnimalItem
            key={animal.id}
            animal={animal}
            imageSize={fallbackSize}
            width={itemWidth}
          />
        ))}
      </CardList>
    </PageSection>
  )
}

function PageSection({
  children,
  className,
  ...rest
}: React.ComponentPropsWithoutRef<"section">) {
  return (
    <section
      {...rest}
      className={cn(
        "scrollbars-none grid grid-cols-[auto] justify-items-center overflow-auto",
        className,
      )}
    >
      <div className="flex px-3 md:px-5 print:px-0 print:md:px-0">
        {children}
      </div>
    </section>
  )
}

function CardList({
  className,
  ...rest
}: React.ComponentPropsWithoutRef<"ul">) {
  return (
    <ul
      {...rest}
      className={cn(
        "flex aspect-A4-landscape w-[29.6cm] flex-wrap content-center justify-center gap-5 bg-fond-blanc p-5",
      )}
    />
  )
}

function AnimalItem({
  animal,
  imageSize,
  width,
  className,
  ...rest
}: React.ComponentPropsWithoutRef<"li"> & {
  animal: Awaited<SerializeFrom<typeof loader>["animals"]>[number]
  imageSize: DynamicImageProps["fallbackSize"]
  width: number
}) {
  return (
    <li
      {...rest}
      className={cn("grid flex-none grid-cols-1 gap-1", className)}
      style={{ width }}
    >
      <BaseImage
        src={createCloudinaryUrl(
          CLIENT_ENV.CLOUDINARY_CLOUD_NAME,
          animal.avatar,
          {
            size: imageSize,
            aspectRatio: "4:3",
          },
        )}
        alt={animal.name}
        aspectRatio="4:3"
        className="w-full rounded-3"
      />

      <p className="grid auto-cols-fr grid-flow-col grid-cols-[auto] gap-1 text-body-emphasis">
        <span
          className={cn(
            "flex h-5.5 items-center",
            animal.gender === Gender.FEMALE
              ? "text-texte-femelle"
              : "text-texte-lien",
          )}
        >
          <Icon href={GENDER_ICON[animal.gender].solid} />
        </span>

        <span className="truncate">{animal.name}</span>
      </p>
    </li>
  )
}
