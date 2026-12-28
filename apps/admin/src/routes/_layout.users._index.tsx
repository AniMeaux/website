import { cn } from "@animeaux/core"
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

import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { Paginator } from "#i/core/controllers/paginator.js"
import { SortAndFiltersAction } from "#i/core/controllers/sort-and-filters-action.js"
import { SimpleEmpty } from "#i/core/data-display/empty.js"
import { Status } from "#i/core/data-display/status.js"
import { toRoundedRelative } from "#i/core/dates.js"
import { db } from "#i/core/db.server.js"
import { Card } from "#i/core/layout/card.js"
import { PageLayout } from "#i/core/layout/page.js"
import { Routes } from "#i/core/navigation.js"
import { getPageTitle } from "#i/core/page-title.js"
import { prisma } from "#i/core/prisma.server.js"
import { PageSearchParams } from "#i/core/search-params.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import { Icon } from "#i/generated/icon.js"
import { UserAvatar } from "#i/users/avatar.js"
import { UserFilterForm } from "#i/users/filter-form.js"
import { GROUP_ICON, GROUP_TRANSLATION } from "#i/users/groups.js"
import { UserSearchParams } from "#i/users/search-params.js"

const USER_COUNT_PER_PAGE = 20

export async function loader({ request }: LoaderFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [UserGroup.ADMIN])

  const searchParams = new URL(request.url).searchParams
  const pageSearchParams = PageSearchParams.parse(searchParams)
  const userSearchParams = UserSearchParams.parse(searchParams)

  const { where, orderBy } =
    await db.user.createFindManyParams(userSearchParams)

  const { userCount, users } = await promiseHash({
    userCount: prisma.user.count({ where }),

    users: prisma.user.findMany({
      skip: pageSearchParams.page * USER_COUNT_PER_PAGE,
      take: USER_COUNT_PER_PAGE,
      orderBy,
      where,
      select: {
        displayName: true,
        groups: true,
        id: true,
        isDisabled: true,
        lastActivityAt: true,
      },
    }),
  })

  const pageCount = Math.ceil(userCount / USER_COUNT_PER_PAGE)

  return json({ pageCount, userCount, users })
}

export const meta: MetaFunction = () => {
  return [{ title: getPageTitle("Utilisateurs") }]
}

export default function Route() {
  const { pageCount, userCount, users } = useLoaderData<typeof loader>()
  const [searchParams] = useOptimisticSearchParams()

  return (
    <PageLayout.Root>
      <PageLayout.Content className="flex flex-col gap-3 md:gap-5">
        <SortAndFiltersAction hasSort totalCount={userCount}>
          <UserFilterForm />
        </SortAndFiltersAction>

        <section className="flex flex-col gap-2 md:flex-row md:gap-5">
          <section className="flex flex-col md:min-w-0 md:flex-2 md:shrink-2">
            <Card>
              <Card.Header>
                <Card.Title>
                  {userCount} {userCount > 1 ? "utilisateurs" : "utilisateur"}
                </Card.Title>

                <Action asChild>
                  <BaseLink to={Routes.users.new.toString()}>
                    <Action.Icon href="icon-plus-solid" />
                    Créer
                  </BaseLink>
                </Action>
              </Card.Header>

              <Card.Content hasListItems>
                {users.length > 0 ? (
                  <ul className="grid grid-cols-1">
                    {users.map((user) => (
                      <li
                        key={user.id}
                        className="flex border-t border-bordure-ligne first:border-t-0"
                      >
                        <UserItem user={user} className="w-full" />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <SimpleEmpty
                    isCompact
                    icon="👻"
                    iconAlt="Fantôme"
                    title="Aucun utilisateur trouvé"
                    message="Nous n’avons pas trouvé ce que vous cherchiez. Essayez à nouveau de rechercher."
                    titleElementType="h3"
                    action={
                      !UserSearchParams.isEmpty(searchParams) ? (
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
                <UserFilterForm />
              </Card.Content>
            </Card>
          </aside>
        </section>
      </PageLayout.Content>
    </PageLayout.Root>
  )
}

function UserItem({
  user,
  className,
}: {
  user: SerializeFrom<typeof loader>["users"][number]
  className?: string
}) {
  return (
    <BaseLink
      to={Routes.users.id(user.id).toString()}
      className={cn(
        className,
        "grid grid-cols-auto-fr items-center gap-x-3 gap-y-1 px-1 py-2 hover:bg-charte-creme focus-visible:z-10 focus-visible:focus-ring md:grid-cols-[auto_minmax(0px,1fr)_minmax(0px,2fr)] md:px-3",
      )}
    >
      <UserAvatar isRound user={user} size="md" />

      <span className="flex flex-col">
        <span className="flex flex-wrap items-start gap-x-2">
          <span className="text-body-emphasis">{user.displayName}</span>

          {user.isDisabled ? <Status color="red">Bloqué</Status> : null}
        </span>

        <span className="text-caption-default text-texte-secondaire">
          {user.lastActivityAt == null
            ? "Aucune activité"
            : `Actif ${toRoundedRelative(user.lastActivityAt)}`}
        </span>
      </span>

      <span className="col-start-2 flex flex-wrap gap-x-3 gap-y-1 md:col-start-auto">
        {user.groups.map((group) => (
          <span
            key={group}
            className="inline-flex items-center gap-1 text-caption-default"
          >
            <Icon href={GROUP_ICON[group]} className="text-texte-secondaire" />
            {GROUP_TRANSLATION[group]}
          </span>
        ))}
      </span>
    </BaseLink>
  )
}
