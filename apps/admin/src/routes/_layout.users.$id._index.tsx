import { FormDataDelegate } from "@animeaux/form-data"
import type { Prisma, User } from "@animeaux/prisma"
import { UserGroup } from "@animeaux/prisma"
import { zu } from "@animeaux/zod-utils"
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
  SerializeFrom,
} from "@remix-run/node"
import { json, redirect } from "@remix-run/node"
import { useFetcher, useLoaderData } from "@remix-run/react"
import { DateTime } from "luxon"
import { useEffect, useRef, useState } from "react"
import { promiseHash } from "remix-utils/promise"

import { ActivityAction } from "#i/activity/action.js"
import { ActivityResource } from "#i/activity/resource.js"
import { ActivitySearchParams } from "#i/activity/search-params.js"
import { AnimalItem } from "#i/animals/item.js"
import { getAnimalDisplayName } from "#i/animals/profile/name.js"
import { AnimalSearchParams } from "#i/animals/search-params.js"
import {
  ACTIVE_ANIMAL_STATUS,
  NON_ACTIVE_ANIMAL_STATUS,
} from "#i/animals/status.js"
import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { SimpleEmpty } from "#i/core/data-display/empty.js"
import { ErrorPage, getErrorTitle } from "#i/core/data-display/error-page.js"
import { ErrorsInlineHelper } from "#i/core/data-display/errors.js"
import { BlockHelper, PollenHelper } from "#i/core/data-display/helper.js"
import { toRoundedRelative } from "#i/core/dates.js"
import { db } from "#i/core/db.server.js"
import { NotFoundError, ReferencedError } from "#i/core/errors.server.js"
import { assertIsDefined } from "#i/core/is-defined.server.js"
import { Card } from "#i/core/layout/card.js"
import { PageLayout } from "#i/core/layout/page.js"
import { Routes } from "#i/core/navigation.js"
import { getPageTitle } from "#i/core/page-title.js"
import { Dialog } from "#i/core/popovers/dialog.js"
import { MoreMenu } from "#i/core/popovers/more-menu.js"
import { prisma } from "#i/core/prisma.server.js"
import { badRequest, notFound } from "#i/core/response.server.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import { Icon } from "#i/generated/icon.js"
import { UserAvatar } from "#i/users/avatar.js"
import { DeleteMyselfError, DisableMyselfError } from "#i/users/db.server.js"
import {
  GROUP_DESCRIPTION,
  GROUP_ICON,
  GROUP_TRANSLATION,
  hasGroups,
} from "#i/users/groups.js"
import { UserTab, UserTabSearchParams } from "#i/users/search-params.js"

const ParamsSchema = zu.object({
  id: zu.string().uuid(),
})

const ANIMAL_COUNT = 4
const ACTIVITY_COUNT = 5

export async function loader({ request, params }: LoaderFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { id: true, groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [UserGroup.ADMIN])

  const paramsResult = ParamsSchema.safeParse(params)
  if (!paramsResult.success) {
    throw notFound()
  }

  const managedAnimalsWhere: Prisma.AnimalWhereInput = {
    managerId: paramsResult.data.id,
    status: { in: ACTIVE_ANIMAL_STATUS },
  }

  const nonActiveManagedAnimalsWhere: Prisma.AnimalWhereInput = {
    managerId: paramsResult.data.id,
    status: { in: NON_ACTIVE_ANIMAL_STATUS },
  }

  const {
    activities,
    user,
    managedAnimalCount,
    managedAnimals,
    nonActiveManagedAnimalCount,
    nonActiveManagedAnimals,
  } = await promiseHash({
    activities: prisma.activity.findMany({
      where: { actorId: paramsResult.data.id },
      take: ACTIVITY_COUNT,
      orderBy: { createdAt: "desc" },
      select: {
        action: true,
        animal: { select: { alias: true, name: true } },
        createdAt: true,
        fosterFamily: { select: { displayName: true } },
        id: true,
        resource: true,
      },
    }),

    user: prisma.user.findUnique({
      where: { id: paramsResult.data.id },
      select: {
        id: true,
        displayName: true,
        email: true,
        groups: true,
        isDisabled: true,
        lastActivityAt: true,
      },
    }),

    managedAnimalCount: prisma.animal.count({ where: managedAnimalsWhere }),

    managedAnimals: prisma.animal.findMany({
      where: managedAnimalsWhere,
      take: ANIMAL_COUNT,
      orderBy: { pickUpDate: "desc" },
      select: {
        alias: true,
        avatar: true,
        birthdate: true,
        gender: true,
        hasPendingRequest: true,
        id: true,
        isSterilizationMandatory: true,
        isSterilized: true,
        name: true,
        nextVaccinationDate: true,
        species: true,
        status: true,
      },
    }),

    nonActiveManagedAnimalCount: prisma.animal.count({
      where: nonActiveManagedAnimalsWhere,
    }),

    nonActiveManagedAnimals: prisma.animal.findMany({
      where: nonActiveManagedAnimalsWhere,
      take: ANIMAL_COUNT,
      orderBy: { pickUpDate: "desc" },
      select: {
        alias: true,
        avatar: true,
        birthdate: true,
        gender: true,
        hasPendingRequest: true,
        id: true,
        isSterilizationMandatory: true,
        isSterilized: true,
        name: true,
        nextVaccinationDate: true,
        species: true,
        status: true,
      },
    }),
  })

  assertIsDefined(user)

  return json({
    activities,
    currentUser,
    user,
    managedAnimalCount,
    managedAnimals,
    nonActiveManagedAnimalCount,
    nonActiveManagedAnimals,
  })
}

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  const user = data?.user
  if (user == null) {
    return [{ title: getPageTitle(getErrorTitle(404)) }]
  }

  return [{ title: getPageTitle(user.displayName) }]
}

const DisableActionFormData = FormDataDelegate.create(
  zu.object({
    isDisabled: zu.checkbox(),
  }),
)

export async function action({ request, params }: ActionFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { id: true, groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [UserGroup.ADMIN])

  const paramsResult = ParamsSchema.safeParse(params)
  if (!paramsResult.success) {
    throw notFound()
  }

  if (request.method.toUpperCase() === "DELETE") {
    return await actionDelete({ currentUser, userId: paramsResult.data.id })
  }

  return await actionDisable({
    currentUser,
    request,
    userId: paramsResult.data.id,
  })
}

type ActionData = {
  errors?: string[]
}

async function actionDelete({
  currentUser,
  userId,
}: {
  currentUser: Pick<User, "id">
  userId: User["id"]
}) {
  try {
    await db.user.delete(userId, currentUser)
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw notFound()
    }

    if (error instanceof DeleteMyselfError) {
      throw badRequest()
    }

    if (error instanceof ReferencedError) {
      return json<ActionData>(
        {
          errors: [
            "L’utilisateur ne peut être supprimé tant qu’il gère ou a géré des animaux, ou qu’il a des pré-visites ou commentaires à son nom.",
          ],
        },
        { status: 400 },
      )
    }

    throw error
  }

  // We are forced to redirect to avoid re-calling the loader with a
  // non-existing user.
  throw redirect(Routes.users.toString())
}

async function actionDisable({
  request,
  currentUser,
  userId,
}: Pick<ActionFunctionArgs, "request"> & {
  currentUser: Pick<User, "id">
  userId: User["id"]
}) {
  const formData = DisableActionFormData.safeParse(await request.formData())
  if (!formData.success) {
    throw badRequest()
  }

  try {
    await db.user.setIsDisabled(userId, currentUser, formData.data.isDisabled)
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw notFound()
    }

    if (error instanceof DisableMyselfError) {
      throw badRequest()
    }

    throw error
  }

  return json<ActionData>({})
}

export function ErrorBoundary() {
  return <ErrorPage />
}

export default function Route() {
  const { user } = useLoaderData<typeof loader>()

  return (
    <PageLayout.Root>
      <PageLayout.Header.Root className="flex flex-col">
        <PageLayout.Header.BackLink
          to={{
            pathname: Routes.users.toString(),
            search: UserTabSearchParams.format({
              tab: user.isDisabled ? UserTab.BLOCKED : UserTab.ACTIVE,
            }),
          }}
        >
          Utilisateurs
        </PageLayout.Header.BackLink>
      </PageLayout.Header.Root>

      <PageLayout.Content className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0px,2fr)_minmax(250px,1fr)] md:items-start md:gap-5">
        <div className="flex flex-col gap-3 md:col-span-full md:gap-5">
          {user.isDisabled ? (
            <BlockHelper variant="warning" icon="icon-ban-solid">
              L’accès de {user.displayName} est bloqué.
            </BlockHelper>
          ) : null}

          <TitleCard />
        </div>

        <div className="flex flex-col gap-3 md:gap-5">
          <ManagedAnimalsCard />
          <NonActiveManagedAnimalsCard />
        </div>

        <div className="flex flex-col gap-3 md:gap-5">
          <GroupsCard />
          <ActivitiesCard />
        </div>
      </PageLayout.Content>
    </PageLayout.Root>
  )
}

function TitleCard() {
  const { currentUser, user } = useLoaderData<typeof loader>()

  return (
    <Card>
      <Card.Content className="gap-4 md:flex-row md:items-center">
        <div className="grid min-w-0 flex-1 grid-cols-auto-fr items-center gap-4">
          <UserAvatar isRound user={user} size="lg" />

          <div className="flex min-w-0 flex-col">
            <h1 className="text-title-hero-small wrap-anywhere md:text-title-hero-large">
              {user.displayName}
            </h1>

            <p className="wrap-anywhere">{user.email}</p>

            <p className="text-caption-default text-texte-secondaire">
              {user.lastActivityAt == null
                ? "Aucune activité"
                : `Actif ${toRoundedRelative(user.lastActivityAt)}`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Action asChild variant="secondary">
            <BaseLink to={Routes.users.id(user.id).edit.toString()}>
              <Action.Icon href="icon-pen-solid" />
              Modifier
            </BaseLink>
          </Action>

          {/* Nobody can block nor delete themselves. */}
          {user.id !== currentUser.id ? <ActionsMenu /> : null}
        </div>
      </Card.Content>
    </Card>
  )
}

function GroupsCard() {
  const { user } = useLoaderData<typeof loader>()

  return (
    <Card>
      <Card.Header>
        <Card.Title>Groupes</Card.Title>

        <Action asChild variant="text">
          <BaseLink to={Routes.users.id(user.id).edit.toString()}>
            Modifier
          </BaseLink>
        </Action>
      </Card.Header>

      <Card.Content>
        <ul className="flex flex-col">
          {user.groups.map((group) => (
            <li
              key={group}
              className="grid grid-cols-auto-fr items-center gap-3 border-t border-bordure-ligne py-2"
            >
              <Icon href={GROUP_ICON[group]} className="icon-5" />

              <div className="flex flex-col">
                <p className="text-body-emphasis">{GROUP_TRANSLATION[group]}</p>

                <p className="text-caption-default text-texte-secondaire">
                  {GROUP_DESCRIPTION[group]}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </Card.Content>
    </Card>
  )
}

function ActivitiesCard() {
  const { activities, user } = useLoaderData<typeof loader>()

  return (
    <Card>
      <Card.Header>
        <Card.Title>Dernières actions</Card.Title>

        {activities.length > 0 ? (
          <Action asChild variant="text">
            <BaseLink
              to={{
                pathname: Routes.activity.toString(),
                search: ActivitySearchParams.io.format({
                  usersId: new Set([user.id]),
                }),
              }}
            >
              Tout voir
            </BaseLink>
          </Action>
        ) : null}
      </Card.Header>

      <Card.Content hasListItems={activities.length > 0}>
        {activities.length === 0 ? (
          <SimpleEmpty
            isCompact
            title="Aucune action"
            titleElementType="h3"
            message="Les changements faits par cette personne s’afficheront ici."
          />
        ) : (
          <ul className="flex flex-col">
            {activities.map((activity) => (
              <li
                key={activity.id}
                className="flex border-t border-bordure-ligne"
              >
                <ActivityItem activity={activity} />
              </li>
            ))}
          </ul>
        )}
      </Card.Content>
    </Card>
  )
}

function ActivityItem({
  activity,
}: {
  activity: SerializeFrom<typeof loader>["activities"][number]
}) {
  const name =
    activity.animal != null
      ? getAnimalDisplayName(activity.animal)
      : activity.fosterFamily?.displayName

  return (
    <BaseLink
      to={Routes.activity.id(activity.id).toString()}
      className="flex w-full flex-col px-1 py-2 hover:bg-charte-creme focus-visible:z-10 focus-visible:focus-ring md:px-2"
    >
      <span className="wrap-anywhere">
        {ACTIVITY_ACTION_LABEL[activity.action]}{" "}
        {name != null ? (
          <strong className="text-body-emphasis">{name}</strong>
        ) : (
          // It has been deleted since.
          ACTIVITY_RESOURCE_LABEL[activity.resource]
        )}
      </span>

      <span className="text-caption-default text-texte-secondaire">
        {formatActivityDate(activity.createdAt)}
      </span>
    </BaseLink>
  )
}

const ACTIVITY_ACTION_LABEL: Record<ActivityAction.Enum, string> = {
  [ActivityAction.Enum.CREATE]: "A ajouté",
  [ActivityAction.Enum.DELETE]: "A supprimé",
  [ActivityAction.Enum.UPDATE]: "A modifié",
}

const ACTIVITY_RESOURCE_LABEL: Record<ActivityResource.Enum, string> = {
  [ActivityResource.Enum.ANIMAL]: "un animal",
  [ActivityResource.Enum.FOSTER_FAMILY]: "une famille d’accueil",
}

/**
 * @example "Aujourd’hui, 17 h 34"
 * @example "3 décembre 2026, 9 h 05"
 */
function formatActivityDate(isoDate: string) {
  const date = DateTime.fromISO(isoDate)
  const now = DateTime.now()

  const day = date.hasSame(now, "day")
    ? "Aujourd’hui"
    : date.hasSame(now.minus({ days: 1 }), "day")
      ? "Hier"
      : date.toFormat(date.hasSame(now, "year") ? "d MMMM" : "d MMMM yyyy")

  return `${day}, ${date.toFormat("H 'h' mm")}`
}

function ManagedAnimalsCard() {
  const { user, managedAnimalCount, managedAnimals } =
    useLoaderData<typeof loader>()
  const isManager = hasGroups(user, [UserGroup.ANIMAL_MANAGER])

  return (
    <Card>
      <Card.Header>
        <Card.Title>
          {managedAnimalCount === 0
            ? "À sa charge"
            : managedAnimalCount > 1
              ? `${managedAnimalCount} animaux à sa charge`
              : "1 animal à sa charge"}
        </Card.Title>

        {managedAnimalCount > 0 ? (
          <Action asChild variant="text">
            <BaseLink
              to={{
                pathname: Routes.animals.toString(),
                search: AnimalSearchParams.format({
                  statuses: new Set(ACTIVE_ANIMAL_STATUS),
                  managersId: new Set([user.id]),
                }),
              }}
            >
              Tout voir
            </BaseLink>
          </Action>
        ) : null}
      </Card.Header>

      <Card.Content hasListItems={managedAnimalCount > 0}>
        {managedAnimalCount === 0 ? (
          <SimpleEmpty
            isCompact
            title="Aucun animal à sa charge"
            titleElementType="h3"
            message={
              isManager ? (
                "Les animaux que cette personne gère s’afficheront ici."
              ) : (
                <>
                  Seuls les membres du groupe{" "}
                  <strong className="text-body-emphasis">
                    {GROUP_TRANSLATION[UserGroup.ANIMAL_MANAGER]}
                  </strong>{" "}
                  peuvent avoir des animaux à leur charge.
                </>
              )
            }
            action={
              isManager ? (
                <Action asChild variant="secondary">
                  <BaseLink to={Routes.animals.toString()}>
                    Voir les animaux
                  </BaseLink>
                </Action>
              ) : null
            }
          />
        ) : (
          <ul className="grid grid-cols-2 gap-1 md:grid-cols-4">
            {managedAnimals.map((animal) => (
              <li key={animal.id} className="flex flex-col">
                <AnimalItem
                  animal={animal}
                  imageSizeMapping={{ default: "50vw", md: "150px" }}
                />
              </li>
            ))}
          </ul>
        )}
      </Card.Content>
    </Card>
  )
}

function NonActiveManagedAnimalsCard() {
  const { user, nonActiveManagedAnimalCount, nonActiveManagedAnimals } =
    useLoaderData<typeof loader>()
  const isManager = hasGroups(user, [UserGroup.ANIMAL_MANAGER])

  return (
    <Card>
      <Card.Header>
        <Card.Title>
          {nonActiveManagedAnimalCount === 0
            ? "Animaux gérés et sortis"
            : nonActiveManagedAnimalCount > 1
              ? `${nonActiveManagedAnimalCount} animaux gérés et sortis`
              : "1 animal géré et sorti"}
        </Card.Title>

        {nonActiveManagedAnimalCount > 0 ? (
          <Action asChild variant="text">
            <BaseLink
              to={{
                pathname: Routes.animals.toString(),
                search: AnimalSearchParams.format({
                  statuses: new Set(NON_ACTIVE_ANIMAL_STATUS),
                  managersId: new Set([user.id]),
                }),
              }}
            >
              Tout voir
            </BaseLink>
          </Action>
        ) : null}
      </Card.Header>

      <Card.Content hasListItems={nonActiveManagedAnimalCount > 0}>
        {nonActiveManagedAnimalCount === 0 ? (
          <SimpleEmpty
            isCompact
            title="Aucun animal géré et sorti"
            titleElementType="h3"
            message={
              isManager ? (
                "Les animaux gérés puis sortis s’afficheront ici."
              ) : (
                <>
                  Seuls les membres du groupe{" "}
                  <strong className="text-body-emphasis">
                    {GROUP_TRANSLATION[UserGroup.ANIMAL_MANAGER]}
                  </strong>{" "}
                  peuvent gérer des animaux.
                </>
              )
            }
          />
        ) : (
          <ul className="grid grid-cols-2 gap-1 md:grid-cols-4">
            {nonActiveManagedAnimals.map((animal) => (
              <li key={animal.id} className="flex flex-col">
                <AnimalItem
                  animal={animal}
                  imageSizeMapping={{ default: "50vw", md: "150px" }}
                />
              </li>
            ))}
          </ul>
        )}
      </Card.Content>
    </Card>
  )
}

function ActionsMenu() {
  const { user } = useLoaderData<typeof loader>()
  const [openedDialog, setOpenedDialog] = useState<null | "delete" | "disable">(
    null,
  )

  return (
    <>
      <MoreMenu>
        <MoreMenu.ActionItem
          icon="icon-ban-solid"
          onSelect={() => setOpenedDialog("disable")}
        >
          {user.isDisabled ? "Débloquer" : "Bloquer"}
        </MoreMenu.ActionItem>

        <MoreMenu.Separator />

        <MoreMenu.ActionItem
          isDanger
          icon="icon-trash-solid"
          onSelect={() => setOpenedDialog("delete")}
        >
          Supprimer
        </MoreMenu.ActionItem>
      </MoreMenu>

      <DisableDialog
        isOpened={openedDialog === "disable"}
        onClose={() => setOpenedDialog(null)}
      />

      <DeleteDialog
        isOpened={openedDialog === "delete"}
        onClose={() => setOpenedDialog(null)}
        onDisable={() => setOpenedDialog("disable")}
      />
    </>
  )
}

function DisableDialog({
  isOpened,
  onClose,
}: {
  isOpened: boolean
  onClose: () => void
}) {
  const { managedAnimalCount, user } = useLoaderData<typeof loader>()
  const fetcher = useFetcher<typeof action>()

  const done = fetcher.state === "idle" && fetcher.data != null
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    if (done) {
      onCloseRef.current()
    }
  }, [done])

  return (
    <Dialog
      open={isOpened}
      onOpenChange={(isOpened) => {
        if (!isOpened) {
          onClose()
        }
      }}
    >
      <Dialog.Content variant={user.isDisabled ? "warning" : "alert"}>
        <Dialog.Header>
          {user.isDisabled ? "Débloquer" : "Bloquer"} l’accès de{" "}
          {user.displayName} ?
        </Dialog.Header>

        <Dialog.Message>
          {user.isDisabled
            ? "Cette personne pourra de nouveau se connecter, avec les mêmes groupes."
            : "Cette personne ne pourra plus se connecter, mais son compte et son historique restent. Vous pourrez la débloquer quand vous voulez."}
        </Dialog.Message>

        {!user.isDisabled && managedAnimalCount > 0 ? (
          <PollenHelper
            title={`Cette personne gère encore ${managedAnimalCount} ${
              managedAnimalCount > 1 ? "animaux" : "animal"
            }`}
            action={
              <Action asChild variant="secondary">
                <BaseLink
                  to={{
                    pathname: Routes.animals.toString(),
                    search: AnimalSearchParams.format({
                      statuses: new Set(ACTIVE_ANIMAL_STATUS),
                      managersId: new Set([user.id]),
                    }),
                  }}
                >
                  {managedAnimalCount > 1 ? "Les voir" : "Le voir"}
                </BaseLink>
              </Action>
            }
          >
            Pensez à {managedAnimalCount > 1 ? "les" : "le"} confier à quelqu’un
            d’autre.
          </PollenHelper>
        ) : null}

        <Dialog.Actions>
          <Dialog.CloseAction>Annuler</Dialog.CloseAction>

          <fetcher.Form method="POST" className="flex">
            {!user.isDisabled ? (
              <input
                type="hidden"
                name={DisableActionFormData.keys.isDisabled}
                value="on"
              />
            ) : null}

            <Dialog.ConfirmAction type="submit">
              {user.isDisabled ? "Débloquer" : "Bloquer"}
            </Dialog.ConfirmAction>
          </fetcher.Form>
        </Dialog.Actions>
      </Dialog.Content>
    </Dialog>
  )
}

function DeleteDialog({
  isOpened,
  onClose,
  onDisable,
}: {
  isOpened: boolean
  onClose: () => void
  onDisable: () => void
}) {
  const { managedAnimalCount, nonActiveManagedAnimalCount, user } =
    useLoaderData<typeof loader>()
  const fetcher = useFetcher<typeof action>()
  const canDelete =
    managedAnimalCount === 0 && nonActiveManagedAnimalCount === 0

  return (
    <Dialog
      open={isOpened}
      onOpenChange={(isOpened) => {
        if (!isOpened) {
          onClose()
        }
      }}
    >
      <Dialog.Content variant="alert">
        <Dialog.Header>
          {canDelete
            ? `Supprimer le compte de ${user.displayName} ?`
            : `Le compte de ${user.displayName} ne peut pas être supprimé`}
        </Dialog.Header>

        <Dialog.Message>
          {canDelete
            ? "C’est définitif."
            : "Des animaux, présents ou sortis, sont encore gérés par cette personne."}
        </Dialog.Message>

        {!user.isDisabled ? (
          <Dialog.Alternative
            action={
              <Action type="button" variant="secondary" onClick={onDisable}>
                Bloquer plutôt
              </Action>
            }
          >
            <strong className="text-body-emphasis">
              Un simple départ de l’équipe ?
            </strong>
            <br />
            Mieux vaut bloquer son accès.
          </Dialog.Alternative>
        ) : null}

        <ErrorsInlineHelper errors={fetcher.data?.errors} />

        <Dialog.Actions>
          <Dialog.CloseAction>
            {canDelete ? "Annuler" : "Fermer"}
          </Dialog.CloseAction>

          {canDelete ? (
            <fetcher.Form method="DELETE" className="flex">
              <Dialog.ConfirmAction type="submit">
                Oui, supprimer
              </Dialog.ConfirmAction>
            </fetcher.Form>
          ) : null}
        </Dialog.Actions>
      </Dialog.Content>
    </Dialog>
  )
}
