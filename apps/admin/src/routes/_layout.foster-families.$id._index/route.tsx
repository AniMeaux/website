import { FormDataDelegate } from "@animeaux/form-data"
import type { FosterFamily } from "@animeaux/prisma"
import { FosterFamilyAvailability, UserGroup } from "@animeaux/prisma"
import { zu } from "@animeaux/zod-utils"
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/node"
import { json, redirect } from "@remix-run/node"
import { useFetcher, useLoaderData } from "@remix-run/react"
import { DateTime } from "luxon"
import { useEffect, useState } from "react"
import { promiseHash } from "remix-utils/promise"

import { HistoryCard } from "#i/activity/history/card.js"
import { getHistory } from "#i/activity/history/db.server.js"
import {
  getHistoryTabPath,
  isHistoryTab,
} from "#i/activity/history/search-params.js"
import { ActivityResource } from "#i/activity/resource.js"
import { AnimalItem } from "#i/animals/item.js"
import {
  AnimalSearchParams,
  AnimalTab,
  AnimalTabSearchParams,
} from "#i/animals/search-params.js"
import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { Comment } from "#i/core/data-display/comment.js"
import { SimpleEmpty } from "#i/core/data-display/empty.js"
import { ErrorPage, getErrorTitle } from "#i/core/data-display/error-page.js"
import { ErrorsInlineHelper } from "#i/core/data-display/errors.js"
import { BlockHelper, InlineHelper } from "#i/core/data-display/helper.js"
import { db } from "#i/core/db.server.js"
import { NotFoundError, ReferencedError } from "#i/core/errors.server.js"
import { assertIsDefined } from "#i/core/is-defined.server.js"
import { AvatarCard } from "#i/core/layout/avatar-card.js"
import { Card } from "#i/core/layout/card.js"
import { PageLayout } from "#i/core/layout/page.js"
import { PageTabs } from "#i/core/layout/page-tabs.js"
import { getListPath, ListSearchInput } from "#i/core/list-search.js"
import { Routes } from "#i/core/navigation.js"
import { getPageTitle } from "#i/core/page-title.js"
import { Dialog } from "#i/core/popovers/dialog.js"
import { prisma } from "#i/core/prisma.server.js"
import { badRequest, notFound } from "#i/core/response.server.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import { applyAbsences } from "#i/foster-families/absences/absence.js"
import { FosterFamilyAbsenceChip } from "#i/foster-families/absences/chip.js"
import { getAvailabilitySelect } from "#i/foster-families/absences/db.server.js"
import { ActionFormData } from "#i/foster-families/action-form-data.js"
import {
  AVATAR_COLOR_BY_AVAILABILITY,
  FosterFamilyAvatar,
} from "#i/foster-families/avatar.js"
import {
  ArchiveBannedFosterFamilyError,
  FAMILY_ANIMALS_ARGS,
} from "#i/foster-families/db.server.js"

import { AcceptanceCard } from "./acceptance-card.js"
import { CapacityHelper } from "./capacity-helper.js"
import { ContactCard } from "./contact-card.js"
import { HouseholdCard } from "./household-card.js"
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
  ])

  const paramsResult = ParamsSchema.safeParse(params)
  if (!paramsResult.success) {
    throw notFound()
  }

  const { catAndDogCounts, fosterFamily, fosterAnimalCount, fosterAnimals } =
    await promiseHash({
      catAndDogCounts: db.fosterFamily.getCatAndDogCounts([
        paramsResult.data.id,
      ]),

      fosterFamily: prisma.fosterFamily.findUnique({
        where: { id: paramsResult.data.id },
        select: {
          emergencies: true,
          address: true,
          agesToHost: true,
          careToProvide: true,
          durationsToHost: true,
          gendersToHost: true,
          hasBalcony: true,
          hasFamilyAnimals: true,
          hasSecuredWindows: true,
          hasSupplyAccess: true,
          hasVehicle: true,
          hasVetAccess: true,
          hasChildren: true,
          temperamentsToHost: true,
          type: true,
          childrenBirthYears: true,
          surface: true,
          familyAnimals: FAMILY_ANIMALS_ARGS,
          ...getAvailabilitySelect(),
          exclusivityReason: true,
          city: true,
          comments: true,
          displayName: true,
          email: true,
          garden: true,
          housing: true,
          id: true,
          isArchived: true,
          isBanned: true,
          phone: true,
          preVisitDate: true,
          preVisitExternalName: true,
          preVisitType: true,
          preVisitUser: { select: { id: true, displayName: true } },
          speciesAlreadyPresent: true,
          speciesToHost: true,
          zipCode: true,
        },
      }),

      fosterAnimalCount: prisma.animal.count({
        where: { fosterFamilyId: paramsResult.data.id },
      }),

      fosterAnimals: prisma.animal.findMany({
        where: { fosterFamilyId: paramsResult.data.id },
        take: 5,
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
          manager: { select: { displayName: true } },
          name: true,
          nextVaccinationDate: true,
          species: true,
          status: true,
        },
      }),
    })

  assertIsDefined(fosterFamily)

  const { searchParams } = new URL(request.url)

  return json({
    fosterFamily: {
      ...applyAbsences(fosterFamily),
      // Told apart from the availability, which is replaced during an absence.
      exclusivity:
        fosterFamily.availability === FosterFamilyAvailability.EXCLUSIVE
          ? { reason: fosterFamily.exclusivityReason }
          : null,
      catAndDogCount: catAndDogCounts.get(fosterFamily.id) ?? {
        fostered: 0,
        owned: 0,
      },
    },
    fosterAnimalCount,
    fosterAnimals,
    // The whole page is only for admins and animal managers.
    history: isHistoryTab(searchParams)
      ? await getHistory({
          resource: ActivityResource.Enum.FOSTER_FAMILY,
          resourceId: fosterFamily.id,
          searchParams,
        })
      : null,
  })
}

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  const fosterFamily = data?.fosterFamily
  if (fosterFamily == null) {
    return [{ title: getPageTitle(getErrorTitle(404)) }]
  }

  return [{ title: getPageTitle(fosterFamily.displayName) }]
}

const SharedActionFormData = FormDataDelegate.create(
  zu.object({
    action: zu.enum(["ARCHIVE", "BAN", "LIFT_EXCLUSIVITY"]),
  }),
)

const BanActionFormData = FormDataDelegate.create(
  zu.object({
    isBanned: zu.checkbox(),
  }),
)

const ArchiveActionFormData = FormDataDelegate.create(
  zu.object({
    isArchived: zu.checkbox(),
  }),
)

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

  const rawFormData = await request.formData()

  if (request.method.toUpperCase() === "DELETE") {
    return await actionDelete({
      fosterFamilyId: paramsResult.data.id,
      formData: rawFormData,
      currentUser,
    })
  }

  const formData = SharedActionFormData.safeParse(rawFormData)
  if (!formData.success) {
    throw badRequest()
  }

  if (formData.data.action === "BAN") {
    return await actionBan({
      fosterFamilyId: paramsResult.data.id,
      formData: rawFormData,
      currentUser,
    })
  }

  if (formData.data.action === "LIFT_EXCLUSIVITY") {
    return await actionLiftExclusivity({
      fosterFamilyId: paramsResult.data.id,
      currentUser,
    })
  }

  return await actionArchive({
    fosterFamilyId: paramsResult.data.id,
    formData: rawFormData,
    currentUser,
  })
}

type ActionData = {
  errors?: string[]
}

async function actionDelete({
  fosterFamilyId,
  currentUser,
  formData,
}: {
  fosterFamilyId: FosterFamily["id"]
  currentUser: { id: string }
  formData: FormData
}) {
  try {
    await db.fosterFamily.delete(fosterFamilyId, currentUser)
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw notFound()
    }

    if (error instanceof ReferencedError) {
      return json(
        {
          errors: [
            "La famille d’accueil ne peut être supprimée tant qu’elle a des animaux accueillis.",
          ],
        },
        { status: 400 },
      )
    }

    throw error
  }

  // We are forced to redirect to avoid re-calling the loader with a
  // non-existing foster family.
  throw redirect(getListPath(Routes.fosterFamilies.toString(), formData))
}

async function actionArchive({
  fosterFamilyId,
  currentUser,
  formData,
}: {
  fosterFamilyId: FosterFamily["id"]
  currentUser: { id: string }
  formData: FormData
}) {
  const parsedData = ArchiveActionFormData.safeParse(formData)
  if (!parsedData.success) {
    throw badRequest()
  }

  try {
    await db.fosterFamily.update(
      fosterFamilyId,
      { isArchived: parsedData.data.isArchived },
      currentUser,
    )
  } catch (error) {
    if (error instanceof ArchiveBannedFosterFamilyError) {
      return json<ActionData>(
        {
          errors: [
            "La famille d’accueil est bannie, débannissez-la avant de l’archiver.",
          ],
        },
        { status: 400 },
      )
    }

    if (error instanceof NotFoundError) {
      throw notFound()
    }

    throw error
  }

  return json<ActionData>({})
}

async function actionBan({
  fosterFamilyId,
  currentUser,
  formData,
}: {
  fosterFamilyId: FosterFamily["id"]
  currentUser: { id: string }
  formData: FormData
}) {
  const parsedData = BanActionFormData.safeParse(formData)
  if (!parsedData.success) {
    throw badRequest()
  }

  try {
    await db.fosterFamily.update(
      fosterFamilyId,
      { isBanned: parsedData.data.isBanned },
      currentUser,
    )
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw notFound()
    }

    throw error
  }

  return json<ActionData>({})
}

async function actionLiftExclusivity({
  fosterFamilyId,
  currentUser,
}: {
  fosterFamilyId: FosterFamily["id"]
  currentUser: { id: string }
}) {
  try {
    await db.fosterFamily.liftExclusivity(fosterFamilyId, currentUser)
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw notFound()
    }

    throw error
  }

  return json<ActionData>({})
}

export function ErrorBoundary() {
  return <ErrorPage />
}

export default function Route() {
  const { fosterFamily, history } = useLoaderData<typeof loader>()

  return (
    <PageLayout.Root>
      <PageLayout.Content className="flex flex-col gap-3 md:gap-5">
        {fosterFamily.isBanned ? (
          <BlockHelper variant="warning" icon="icon-ban-solid">
            {fosterFamily.displayName} est actuellement banni.
          </BlockHelper>
        ) : null}
        {fosterFamily.isArchived ? (
          <BlockHelper variant="neutral" icon="icon-ban-solid">
            {fosterFamily.displayName} est actuellement archivé.
          </BlockHelper>
        ) : null}
        <HeaderCard />

        <PageTabs>
          <PageTabs.Link
            isActive={history == null}
            to={Routes.fosterFamilies.id(fosterFamily.id).toString()}
          >
            Résumé
          </PageTabs.Link>

          <PageTabs.Link
            isActive={history != null}
            to={getHistoryTabPath(
              Routes.fosterFamilies.id(fosterFamily.id).toString(),
            )}
          >
            Historique
          </PageTabs.Link>
        </PageTabs>

        {history != null ? (
          <HistoryCard
            history={history}
            resource={ActivityResource.Enum.FOSTER_FAMILY}
          />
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
        <ContactCard />
        <SituationCard />
        <CommentsCard />
        <FosterAnimalsCard />
        <AcceptanceCard />
        <HouseholdCard />
        <ActionsCard />
      </section>

      <section className="hidden md:grid md:grid-cols-[minmax(0px,2fr)_minmax(250px,1fr)] md:items-start md:gap-5">
        <section className="md:flex md:flex-col md:gap-5">
          <ContactCard />
          <FosterAnimalsCard />
          <HouseholdCard />
        </section>

        <section className="md:flex md:flex-col md:gap-5">
          <SituationCard />
          <AcceptanceCard />
          <CommentsCard />
          <ActionsCard />
        </section>
      </section>
    </>
  )
}

function HeaderCard() {
  const { fosterFamily } = useLoaderData<typeof loader>()

  return (
    <AvatarCard>
      <AvatarCard.BackgroundColor
        color={AVATAR_COLOR_BY_AVAILABILITY[fosterFamily.availability]}
      />

      <AvatarCard.Content>
        <AvatarCard.Avatar>
          <FosterFamilyAvatar fosterFamily={fosterFamily} size="lg" />
        </AvatarCard.Avatar>

        <AvatarCard.Lines>
          <AvatarCard.FirstLine>
            <h1>{fosterFamily.displayName}</h1>
          </AvatarCard.FirstLine>

          <span className="flex empty:hidden">
            <FosterFamilyAbsenceChip absence={fosterFamily.absence} />
          </span>
        </AvatarCard.Lines>

        <Action asChild variant="text">
          <BaseLink
            to={Routes.fosterFamilies.id(fosterFamily.id).edit.toString()}
          >
            Modifier
          </BaseLink>
        </Action>
      </AvatarCard.Content>
    </AvatarCard>
  )
}

function CommentsCard() {
  const { fosterFamily } = useLoaderData<typeof loader>()

  if (fosterFamily.comments == null) {
    return null
  }

  return (
    <Card>
      <Card.Header>
        <Card.Title>Commentaires privés</Card.Title>

        <Action asChild variant="text">
          <BaseLink
            to={{
              pathname: Routes.fosterFamilies
                .id(fosterFamily.id)
                .edit.toString(),
              hash: ActionFormData.keys.comments,
            }}
          >
            Modifier
          </BaseLink>
        </Action>
      </Card.Header>

      <Card.Content>
        <Comment>{fosterFamily.comments}</Comment>
      </Card.Content>
    </Card>
  )
}

function FosterAnimalsCard() {
  const { fosterFamily, fosterAnimalCount, fosterAnimals } =
    useLoaderData<typeof loader>()

  return (
    <Card>
      <Card.Header>
        <Card.Title>
          {fosterAnimalCount === 0
            ? "Animaux accueillis"
            : fosterAnimalCount > 1
              ? `${fosterAnimalCount} animaux accueillis`
              : "1 animal accueillis"}
        </Card.Title>

        {fosterAnimalCount > 0 ? (
          <Action asChild variant="text">
            <BaseLink
              to={{
                pathname: Routes.animals.toString(),
                search: AnimalTabSearchParams.set(
                  AnimalSearchParams.create({
                    fosterFamiliesId: new Set([fosterFamily.id]),
                  }),
                  { tab: AnimalTab.ALL },
                ).toString(),
              }}
            >
              Tout voir
            </BaseLink>
          </Action>
        ) : null}
      </Card.Header>

      <div className="px-4 pb-3 md:px-5">
        <CapacityHelper />
      </div>

      <Card.Content hasHorizontalScroll={fosterAnimalCount > 0}>
        {fosterAnimalCount === 0 ? (
          <SimpleEmpty
            isCompact
            titleElementType="h3"
            title="Aucun animal accueilli"
            message="Les animaux placés dans cette famille s’afficheront ici."
            action={
              <Action asChild variant="secondary">
                <BaseLink to={Routes.animals.toString()}>
                  Voir les animaux
                </BaseLink>
              </Action>
            }
          />
        ) : (
          <>
            {fosterFamily.availability === FosterFamilyAvailability.AVAILABLE &&
            fosterFamily.availabilityExpirationDate != null ? (
              <span className="grid grid-cols-1 px-4 md:px-5">
                <InlineHelper variant="warning" icon="icon-clock-solid">
                  {fosterFamily.displayName} ne sera plus disponible à partir du{" "}
                  {DateTime.fromISO(fosterFamily.availabilityExpirationDate)
                    .plus({ days: 1 })
                    .toLocaleString(DateTime.DATE_FULL)}
                  .
                </InlineHelper>
              </span>
            ) : null}

            <ul className="flex">
              {fosterAnimals.map((animal) => (
                <li
                  key={animal.id}
                  className="flex flex-none flex-col first:pl-3 last:pr-3 md:first:pl-3 md:last:pr-3"
                >
                  <AnimalItem
                    animal={animal}
                    imageSizeMapping={{ default: "150px" }}
                    className="w-40 md:w-45"
                  />
                </li>
              ))}
            </ul>
          </>
        )}
      </Card.Content>
    </Card>
  )
}

function ActionsCard() {
  const { fosterFamily } = useLoaderData<typeof loader>()
  const [isArchiveDialogOpened, setIsArchiveDialogOpened] = useState(false)

  return (
    <Card>
      <Card.Header>
        <Card.Title>Actions</Card.Title>
      </Card.Header>

      <Card.Content>
        <div className="flex flex-col gap-2">
          {fosterFamily.exclusivity != null ? <ActionLiftExclusivity /> : null}
          <ActionBan />
          {!fosterFamily.isBanned ? (
            <ActionArchive
              isDialogOpened={isArchiveDialogOpened}
              setIsDialogOpened={setIsArchiveDialogOpened}
            />
          ) : null}
          <ActionDelete onArchive={() => setIsArchiveDialogOpened(true)} />
        </div>
      </Card.Content>
    </Card>
  )
}

/** Unmounted once lifted, so there is no need to close the dialog. */
function ActionLiftExclusivity() {
  const { fosterFamily } = useLoaderData<typeof loader>()
  const fetcher = useFetcher<typeof action>()

  return (
    <Dialog>
      <Dialog.Trigger asChild>
        <Action variant="secondary">
          <Action.Icon href="icon-lock-solid" />
          Lever l’exclusivité
        </Action>
      </Dialog.Trigger>

      <Dialog.Content variant="warning">
        <Dialog.Header>
          Lever l’exclusivité de {fosterFamily.displayName} ?
        </Dialog.Header>

        <Dialog.Message>
          Elle sera disponible et pourra accueillir d’autres animaux.
        </Dialog.Message>

        <Dialog.Actions>
          <Dialog.CloseAction>Annuler</Dialog.CloseAction>

          <fetcher.Form method="POST" className="flex">
            <input type="hidden" name="action" value="LIFT_EXCLUSIVITY" />

            <Dialog.ConfirmAction
              type="submit"
              disabled={fetcher.state !== "idle"}
            >
              Oui, lever
            </Dialog.ConfirmAction>
          </fetcher.Form>
        </Dialog.Actions>
      </Dialog.Content>
    </Dialog>
  )
}

function ActionBan() {
  const { fosterFamily } = useLoaderData<typeof loader>()
  const fetcher = useFetcher<typeof action>()
  const [isDialogOpened, setIsDialogOpened] = useState(false)

  const done = fetcher.state === "idle" && fetcher.data != null
  useEffect(() => {
    if (done) {
      setIsDialogOpened(false)
    }
  }, [done])

  return (
    <Dialog open={isDialogOpened} onOpenChange={setIsDialogOpened}>
      <Dialog.Trigger asChild>
        <Action variant="secondary">
          <Action.Icon href="icon-ban-solid" />
          {fosterFamily.isBanned ? "Débannir" : "Bannir"}
        </Action>
      </Dialog.Trigger>

      <Dialog.Content variant={fosterFamily.isBanned ? "warning" : "alert"}>
        <Dialog.Header>
          {fosterFamily.isBanned ? "Débannir" : "Bannir"}{" "}
          {fosterFamily.displayName}
        </Dialog.Header>

        <Dialog.Message>
          Êtes-vous sûr de vouloir{" "}
          {fosterFamily.isBanned ? "débannir" : "bannir"}{" "}
          <strong className="text-body-emphasis">
            {fosterFamily.displayName}
          </strong>
          {" "}?
        </Dialog.Message>

        <ErrorsInlineHelper errors={fetcher.data?.errors} />

        <Dialog.Actions>
          <Dialog.CloseAction>Annuler</Dialog.CloseAction>

          <fetcher.Form method="POST" className="flex">
            <input type="hidden" name="action" value="BAN" />

            {!fosterFamily.isBanned ? (
              <input
                type="hidden"
                name={BanActionFormData.keys.isBanned}
                value="on"
              />
            ) : null}

            <Dialog.ConfirmAction type="submit">
              Oui, {fosterFamily.isBanned ? "débannir" : "bannir"}
            </Dialog.ConfirmAction>
          </fetcher.Form>
        </Dialog.Actions>
      </Dialog.Content>
    </Dialog>
  )
}

function ActionArchive({
  isDialogOpened,
  setIsDialogOpened,
}: {
  isDialogOpened: boolean
  setIsDialogOpened: React.Dispatch<boolean>
}) {
  const { fosterFamily } = useLoaderData<typeof loader>()
  const fetcher = useFetcher<typeof action>()

  const done = fetcher.state === "idle" && fetcher.data != null
  useEffect(() => {
    if (done) {
      setIsDialogOpened(false)
    }
  }, [done, setIsDialogOpened])

  return (
    <Dialog open={isDialogOpened} onOpenChange={setIsDialogOpened}>
      <Dialog.Trigger asChild>
        <Action variant="secondary">
          <Action.Icon href="icon-ban-solid" />
          {fosterFamily.isArchived ? "Désarchiver" : "Archiver"}
        </Action>
      </Dialog.Trigger>

      <Dialog.Content variant="warning">
        <Dialog.Header>
          {fosterFamily.isArchived ? "Désarchiver" : "Archiver"}{" "}
          {fosterFamily.displayName}
        </Dialog.Header>

        <Dialog.Message>
          Êtes-vous sûr de vouloir{" "}
          {fosterFamily.isArchived ? "désarchiver" : "archiver"}{" "}
          <strong className="text-body-emphasis">
            {fosterFamily.displayName}
          </strong>
          {" "}?
        </Dialog.Message>

        <ErrorsInlineHelper errors={fetcher.data?.errors} />

        <Dialog.Actions>
          <Dialog.CloseAction>Annuler</Dialog.CloseAction>

          <fetcher.Form method="POST" className="flex">
            <input type="hidden" name="action" value="ARCHIVE" />

            {!fosterFamily.isArchived ? (
              <input
                type="hidden"
                name={ArchiveActionFormData.keys.isArchived}
                value="on"
              />
            ) : null}

            <Dialog.ConfirmAction type="submit">
              Oui, {fosterFamily.isArchived ? "désarchiver" : "archiver"}
            </Dialog.ConfirmAction>
          </fetcher.Form>
        </Dialog.Actions>
      </Dialog.Content>
    </Dialog>
  )
}

function ActionDelete({ onArchive }: { onArchive: () => void }) {
  const { fosterFamily, fosterAnimalCount } = useLoaderData<typeof loader>()
  const canDelete = fosterAnimalCount === 0
  const canArchive = !fosterFamily.isBanned && !fosterFamily.isArchived
  const fetcher = useFetcher<typeof action>()
  const [isHelperVisible, setIsHelperVisible] = useState(false)

  return (
    <>
      {isHelperVisible ? (
        <InlineHelper
          variant="info"
          action={
            <button onClick={() => setIsHelperVisible(false)}>Fermer</button>
          }
        >
          La famille d’accueil ne peut être supprimée tant qu’elle a des animaux
          accueillis.
        </InlineHelper>
      ) : null}

      <Dialog>
        <Dialog.Trigger
          asChild
          onClick={
            canDelete
              ? undefined
              : (event) => {
                  // Don't open de dialog.
                  event.preventDefault()

                  setIsHelperVisible(true)
                }
          }
        >
          <Action variant="danger">
            <Action.Icon href="icon-trash-solid" />
            Supprimer
          </Action>
        </Dialog.Trigger>

        <Dialog.Content variant="alert">
          <Dialog.Header>Supprimer {fosterFamily.displayName} ?</Dialog.Header>

          <Dialog.Message>
            À utiliser pour une fiche créée par erreur, c’est définitif.
          </Dialog.Message>

          {canArchive ? (
            <Dialog.Alternative
              action={
                <Dialog.CloseAction onClick={onArchive}>
                  Archiver plutôt
                </Dialog.CloseAction>
              }
            >
              <strong className="text-body-emphasis">
                Elle arrête d’accueillir ?
              </strong>
              <br />
              Mieux vaut archiver sa fiche.
            </Dialog.Alternative>
          ) : null}

          <ErrorsInlineHelper errors={fetcher.data?.errors} />

          <Dialog.Actions>
            <Dialog.CloseAction>Annuler</Dialog.CloseAction>

            <fetcher.Form method="DELETE" className="flex">
              <ListSearchInput />

              <Dialog.ConfirmAction type="submit">
                Oui, supprimer
              </Dialog.ConfirmAction>
            </fetcher.Form>
          </Dialog.Actions>
        </Dialog.Content>
      </Dialog>
    </>
  )
}
