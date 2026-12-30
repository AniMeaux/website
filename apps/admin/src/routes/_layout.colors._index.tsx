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

import { ColorFilterForm } from "#i/colors/filter-form.js"
import { ColorSearchParams } from "#i/colors/search-params.js"
import { ColorSwatch } from "#i/colors/swatch.js"
import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { Paginator } from "#i/core/controllers/paginator.js"
import { SortAndFiltersAction } from "#i/core/controllers/sort-and-filters-action.js"
import { SearchEmpty } from "#i/core/data-display/search-empty.js"
import { db } from "#i/core/db.server.js"
import { NotFoundError, ReferencedError } from "#i/core/errors.server.js"
import { Card } from "#i/core/layout/card.js"
import { PageLayout } from "#i/core/layout/page.js"
import { Routes } from "#i/core/navigation.js"
import { getPageTitle } from "#i/core/page-title.js"
import { Dialog } from "#i/core/popovers/dialog.js"
import { MoreMenu } from "#i/core/popovers/more-menu.js"
import { prisma } from "#i/core/prisma.server.js"
import { badRequest, notFound } from "#i/core/response.server.js"
import { PageSearchParams } from "#i/core/search-params.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"

const COLOR_COUNT_PER_PAGE = 50

export async function loader({ request }: LoaderFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [UserGroup.ADMIN])

  const searchParams = new URL(request.url).searchParams
  const pageSearchParams = PageSearchParams.parse(searchParams)
  const colorSearchParams = ColorSearchParams.parse(searchParams)

  const { where, orderBy } =
    await db.color.createFindManyParams(colorSearchParams)

  const { colors, totalCount } = await promiseHash({
    totalCount: prisma.color.count({ where }),

    colors: prisma.color.findMany({
      skip: pageSearchParams.page * COLOR_COUNT_PER_PAGE,
      take: COLOR_COUNT_PER_PAGE,
      orderBy,
      where,
      select: {
        id: true,
        mainShade: true,
        markShade: true,
        name: true,
        pattern: true,
        _count: {
          select: {
            animals: true,
          },
        },
      },
    }),
  })

  const pageCount = Math.ceil(totalCount / COLOR_COUNT_PER_PAGE)

  return json({ totalCount, pageCount, colors })
}

export const meta: MetaFunction = () => {
  return [{ title: getPageTitle("Couleurs") }]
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
    await db.color.delete(formData.data.id)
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
  const { totalCount, pageCount, colors } = useLoaderData<typeof loader>()
  const [searchParams] = useOptimisticSearchParams()

  return (
    <PageLayout.Root>
      <PageLayout.Header.Root className="grid grid-cols-fr-auto items-center gap-2">
        <PageLayout.Header.Title>Couleurs</PageLayout.Header.Title>

        <Action asChild>
          <BaseLink to={Routes.colors.new.toString()}>
            <Action.Icon href="icon-plus-solid" />
            Créer
          </BaseLink>
        </Action>
      </PageLayout.Header.Root>

      <PageLayout.Content className="flex flex-col gap-3 md:flex-row md:gap-5">
        <SortAndFiltersAction hasSort totalCount={totalCount}>
          <ColorFilterForm />
        </SortAndFiltersAction>

        <section className="flex flex-col md:min-w-0 md:flex-2 md:shrink-2">
          <Card>
            <Card.Content hasListItems>
              {colors.length > 0 ? (
                <ul className="grid grid-cols-1">
                  {colors.map((color) => (
                    <li
                      key={color.id}
                      className="flex border-t border-bordure-ligne first:border-t-0"
                    >
                      <ColorItem color={color} className="w-full" />
                    </li>
                  ))}
                </ul>
              ) : (
                <SearchEmpty
                  isFiltered={!ColorSearchParams.isEmpty(searchParams)}
                  title="Aucune couleur trouvée"
                  message="Les couleurs s’afficheront ici."
                  action={
                    <Action asChild variant="secondary">
                      <BaseLink to={Routes.colors.new.toString()}>
                        Créer une couleur
                      </BaseLink>
                    </Action>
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
              <ColorFilterForm />
            </Card.Content>
          </Card>
        </aside>
      </PageLayout.Content>
    </PageLayout.Root>
  )
}

export function ColorItem({
  color,
  className,
}: {
  color: SerializeFrom<typeof loader>["colors"][number]
  className?: string
}) {
  const fetcher = useFetcher<typeof action>()

  return (
    <span
      className={cn(
        "grid grid-cols-[auto_minmax(0px,1fr)_auto_auto] items-center gap-3 py-1 pl-1 md:pl-3",
        className,
      )}
    >
      <span className="flex size-10 items-center justify-center icon-5 text-texte-secondaire">
        <ColorSwatch color={color} size="md" />
      </span>

      <span className="text-body-emphasis">{color.name}</span>

      <span className="text-caption-default text-texte-secondaire">
        {color._count.animals === 0
          ? "Aucun animal"
          : `${color._count.animals} ${color._count.animals > 1 ? "animaux" : "animal"}`}
      </span>

      <MoreMenu variant="ghost" label={`Actions pour ${color.name}`}>
        <MoreMenu.EditItem to={Routes.colors.id(color.id).edit.toString()} />

        <MoreMenu.DeleteItem>
          {color._count.animals > 0 ? (
            <Dialog.Content variant="info">
              <Dialog.Header>Supprimer {color.name}</Dialog.Header>

              <Dialog.Message>
                {color._count.animals > 1
                  ? `${color._count.animals} animaux sont de cette couleur. Choisissez-leur d’abord une autre couleur pour pouvoir la supprimer.`
                  : "1 animal est de cette couleur. Choisissez-lui d’abord une autre couleur pour pouvoir la supprimer."}
              </Dialog.Message>

              <Dialog.Actions>
                <Dialog.CloseAction>Fermer</Dialog.CloseAction>
              </Dialog.Actions>
            </Dialog.Content>
          ) : (
            <Dialog.Content variant="alert">
              <Dialog.Header>Supprimer {color.name} ?</Dialog.Header>

              <Dialog.Message>C’est définitif.</Dialog.Message>

              <Dialog.Actions>
                <Dialog.CloseAction>Annuler</Dialog.CloseAction>

                <fetcher.Form method="DELETE" className="flex">
                  <Dialog.ConfirmAction
                    type="submit"
                    name={DeleteActionFormData.keys.id}
                    value={color.id}
                  >
                    Oui, supprimer
                  </Dialog.ConfirmAction>
                </fetcher.Form>
              </Dialog.Actions>
            </Dialog.Content>
          )}
        </MoreMenu.DeleteItem>
      </MoreMenu>
    </span>
  )
}
