import { cn } from "@animeaux/core"
import { FormDataDelegate } from "@animeaux/form-data"
import { UserGroup } from "@animeaux/prisma"
import { useOptimisticSearchParams } from "@animeaux/search-params-io"
import { zu } from "@animeaux/zod-utils"
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
  SerializeFrom,
} from "@remix-run/node"
import { json } from "@remix-run/node"
import { useFetcher, useLoaderData } from "@remix-run/react"
import { promiseHash } from "remix-utils/promise"

import { SPECIES_ICON } from "#i/animals/species.js"
import { BreedFilterForm } from "#i/breeds/filter-form.js"
import { BreedSearchParams } from "#i/breeds/search-params.js"
import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { Paginator } from "#i/core/controllers/paginator.js"
import { SortAndFiltersAction } from "#i/core/controllers/sort-and-filters-action.js"
import { SimpleEmpty } from "#i/core/data-display/empty.js"
import { db } from "#i/core/db.server.js"
import { NotFoundError, ReferencedError } from "#i/core/errors.server.js"
import { Card } from "#i/core/layout/card.js"
import { PageLayout } from "#i/core/layout/page.js"
import { Routes } from "#i/core/navigation.js"
import { getPageTitle } from "#i/core/page-title.js"
import { Dialog } from "#i/core/popovers/dialog.js"
import { prisma } from "#i/core/prisma.server.js"
import { badRequest, notFound } from "#i/core/response.server.js"
import { PageSearchParams } from "#i/core/search-params.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import { Icon } from "#i/generated/icon.js"

const BREED_COUNT_PER_PAGE = 20

export async function loader({ request }: LoaderFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [UserGroup.ADMIN])

  const searchParams = new URL(request.url).searchParams
  const pageSearchParams = PageSearchParams.parse(searchParams)
  const breedSearchParams = BreedSearchParams.parse(searchParams)

  const { where, orderBy } =
    await db.breed.createFindManyParams(breedSearchParams)

  const { breeds, totalCount } = await promiseHash({
    totalCount: prisma.breed.count({ where }),

    breeds: prisma.breed.findMany({
      skip: pageSearchParams.page * BREED_COUNT_PER_PAGE,
      take: BREED_COUNT_PER_PAGE,
      orderBy,
      where,
      select: {
        id: true,
        name: true,
        species: true,
        _count: {
          select: {
            animals: true,
          },
        },
      },
    }),
  })

  const pageCount = Math.ceil(totalCount / BREED_COUNT_PER_PAGE)

  return json({ totalCount, pageCount, breeds })
}

export const meta: MetaFunction = () => {
  return [{ title: getPageTitle("Races") }]
}

const DeleteActionFormData = FormDataDelegate.create(
  zu.object({
    id: zu.string().uuid(),
  }),
)

export async function action({ request }: ActionFunctionArgs) {
  if (request.method.toUpperCase() !== "DELETE") {
    throw notFound()
  }

  const currentUser = await db.currentUser.get(request, {
    select: { groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [UserGroup.ADMIN])

  const formData = DeleteActionFormData.safeParse(await request.formData())
  if (!formData.success) {
    throw badRequest()
  }

  try {
    await db.breed.delete(formData.data.id)
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw notFound()
    }

    if (error instanceof ReferencedError) {
      throw badRequest()
    }

    throw error
  }

  return new Response("OK")
}

export default function Route() {
  const { totalCount, pageCount, breeds } = useLoaderData<typeof loader>()
  const [searchParams] = useOptimisticSearchParams()

  return (
    <PageLayout.Root>
      <PageLayout.Content className="flex flex-col gap-2 md:flex-row md:gap-5">
        <SortAndFiltersAction hasSort totalCount={totalCount}>
          <BreedFilterForm />
        </SortAndFiltersAction>

        <section className="flex flex-col md:min-w-0 md:flex-2 md:shrink-2">
          <Card>
            <Card.Header>
              <Card.Title>
                {totalCount} {totalCount > 1 ? "races" : "race"}
              </Card.Title>

              <Action asChild>
                <BaseLink to={Routes.breeds.new.toString()}>
                  <Action.Icon href="icon-plus-solid" />
                  Créer
                </BaseLink>
              </Action>
            </Card.Header>

            <Card.Content hasListItems>
              {breeds.length > 0 ? (
                <ul className="grid grid-cols-1">
                  {breeds.map((breed) => (
                    <li key={breed.id} className="flex">
                      <BreedItem breed={breed} className="w-full" />
                    </li>
                  ))}
                </ul>
              ) : (
                <SimpleEmpty
                  isCompact
                  icon="🧬"
                  iconAlt="ADN"
                  title="Aucune race trouvée"
                  message="Nous n’avons pas trouvé ce que vous cherchiez. Essayez à nouveau de rechercher."
                  titleElementType="h3"
                  action={
                    !BreedSearchParams.isEmpty(searchParams) ? (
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
              <Card.Title>Trier et filtrer</Card.Title>
            </Card.Header>

            <Card.Content hasVerticalScroll>
              <BreedFilterForm />
            </Card.Content>
          </Card>
        </aside>
      </PageLayout.Content>
    </PageLayout.Root>
  )
}

export function BreedItem({
  breed,
  className,
}: {
  breed: SerializeFrom<typeof loader>["breeds"][number]
  className?: string
}) {
  const fetcher = useFetcher<typeof action>()

  return (
    <span
      className={cn(
        "grid grid-flow-col grid-cols-auto-fr items-start gap-2 px-1 py-2 md:gap-5 md:px-3",
        className,
      )}
    >
      <Icon
        href={SPECIES_ICON[breed.species]}
        className="icon-5 text-texte-secondaire"
      />

      <span className="flex flex-col md:flex-row md:gap-5">
        <span className="text-body-emphasis">{breed.name}</span>

        <span className="text-texte-secondaire">
          {breed._count.animals}{" "}
          {breed._count.animals > 1 ? "animaux" : "animal"}
        </span>
      </span>

      <span className="-my-3 -mr-3 flex items-center">
        <Action
          asChild
          variant="ghost"
          color="gray"
          isIconOnly
          title="Modifier"
        >
          <BaseLink to={Routes.breeds.id(breed.id).edit.toString()}>
            <Action.Icon href="icon-pen-solid" />
          </BaseLink>
        </Action>

        <Dialog>
          <Dialog.Trigger asChild>
            <Action
              variant="ghost"
              color="red"
              isIconOnly
              title={
                breed._count.animals > 0
                  ? "La race ne peut être supprimée tant que des animaux sont de cette race."
                  : "Supprimer"
              }
              disabled={breed._count.animals > 0}
            >
              <Action.Icon href="icon-trash-solid" />
            </Action>
          </Dialog.Trigger>

          <Dialog.Content variant="alert">
            <Dialog.Header>Supprimer {breed.name}</Dialog.Header>

            <Dialog.Message>
              Êtes-vous sûr de vouloir supprimer{" "}
              <strong className="text-body-emphasis">{breed.name}</strong>
              {" "}?
              <br />
              L’action est irréversible.
            </Dialog.Message>

            <Dialog.Actions>
              <Dialog.CloseAction>Annuler</Dialog.CloseAction>

              <fetcher.Form method="DELETE" className="flex">
                <Dialog.ConfirmAction
                  type="submit"
                  name={DeleteActionFormData.keys.id}
                  value={breed.id}
                >
                  Oui, supprimer
                </Dialog.ConfirmAction>
              </fetcher.Form>
            </Dialog.Actions>
          </Dialog.Content>
        </Dialog>
      </span>
    </span>
  )
}
