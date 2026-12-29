import type { Prisma } from "@animeaux/prisma"
import { UserGroup } from "@animeaux/prisma"
import type { LoaderFunctionArgs, MetaFunction } from "@remix-run/node"
import { json } from "@remix-run/node"
import { useLoaderData } from "@remix-run/react"
import { promiseHash } from "remix-utils/promise"

import { AnimalItem } from "#i/animals/item.js"
import { AnimalSearchParams } from "#i/animals/search-params.js"
import {
  ACTIVE_ANIMAL_STATUS,
  NON_ACTIVE_ANIMAL_STATUS,
} from "#i/animals/status.js"
import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { SimpleEmpty } from "#i/core/data-display/empty.js"
import { ItemList, SimpleItem } from "#i/core/data-display/item.js"
import { db } from "#i/core/db.server.js"
import { AvatarCard } from "#i/core/layout/avatar-card.js"
import { Card } from "#i/core/layout/card.js"
import { PageLayout } from "#i/core/layout/page.js"
import { Routes } from "#i/core/navigation.js"
import { getPageTitle } from "#i/core/page-title.js"
import { prisma } from "#i/core/prisma.server.js"
import { Icon } from "#i/generated/icon.js"
import { getUserAvatarColor, UserAvatar } from "#i/users/avatar.js"
import { GROUP_ICON, GROUP_TRANSLATION, hasGroups } from "#i/users/groups.js"

export async function loader({ request }: LoaderFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { id: true, displayName: true, email: true, groups: true },
  })

  const managedAnimalsWhere: Prisma.AnimalWhereInput = {
    managerId: currentUser.id,
    status: { in: ACTIVE_ANIMAL_STATUS },
  }

  const nonActiveManagedAnimalsWhere: Prisma.AnimalWhereInput = {
    managerId: currentUser.id,
    status: { in: NON_ACTIVE_ANIMAL_STATUS },
  }

  const {
    managedAnimalCount,
    managedAnimals,
    nonActiveManagedAnimalCount,
    nonActiveManagedAnimals,
  } = await promiseHash({
    managedAnimalCount: prisma.animal.count({ where: managedAnimalsWhere }),
    managedAnimals: prisma.animal.findMany({
      where: managedAnimalsWhere,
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
        name: true,
        nextVaccinationDate: true,
        species: true,
        status: true,
      },
    }),
  })

  return json({
    currentUser,
    managedAnimalCount,
    managedAnimals,
    nonActiveManagedAnimalCount,
    nonActiveManagedAnimals,
  })
}

export const meta: MetaFunction = () => {
  return [{ title: getPageTitle("Mon profil") }]
}

export default function Route() {
  return (
    <PageLayout.Root>
      <PageLayout.Content className="flex flex-col gap-3 md:gap-5">
        <HeaderCard />

        <section className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0px,2fr)_minmax(250px,1fr)] md:items-start md:gap-5">
          <aside className="flex flex-col gap-2 md:hidden">
            <GroupCard />
          </aside>

          <section className="flex flex-col gap-3 md:gap-5">
            <ManagedAnimalsCard />
            <NonActiveManagedAnimalsCard />
          </section>

          <aside className="flex flex-col gap-3 md:gap-5">
            <div className="hidden md:flex md:flex-col">
              <GroupCard />
            </div>

            <ActionsCard />
          </aside>
        </section>
      </PageLayout.Content>
    </PageLayout.Root>
  )
}

function HeaderCard() {
  const { currentUser } = useLoaderData<typeof loader>()

  return (
    <AvatarCard>
      <AvatarCard.BackgroundColor color={getUserAvatarColor(currentUser)} />

      <AvatarCard.Content>
        <AvatarCard.Avatar>
          <UserAvatar user={currentUser} size="lg" />
        </AvatarCard.Avatar>

        <AvatarCard.Lines>
          <AvatarCard.FirstLine>
            <h1>{currentUser.displayName}</h1>
          </AvatarCard.FirstLine>
          <AvatarCard.SecondLine>
            <p>{currentUser.email}</p>
          </AvatarCard.SecondLine>
        </AvatarCard.Lines>

        <Action asChild variant="text">
          <BaseLink to={Routes.me.editProfile.toString()}>Modifier</BaseLink>
        </Action>
      </AvatarCard.Content>
    </AvatarCard>
  )
}

function GroupCard() {
  const { currentUser } = useLoaderData<typeof loader>()

  return (
    <Card>
      <Card.Header>
        <Card.Title>Groupes</Card.Title>
      </Card.Header>

      <Card.Content>
        <ItemList>
          {currentUser.groups.map((group) => (
            <SimpleItem key={group} icon={<Icon href={GROUP_ICON[group]} />}>
              {GROUP_TRANSLATION[group]}
            </SimpleItem>
          ))}
        </ItemList>
      </Card.Content>
    </Card>
  )
}

function ActionsCard() {
  return (
    <Card>
      <Card.Header>
        <Card.Title>Sécurité</Card.Title>
      </Card.Header>

      <Card.Content>
        <Action asChild variant="secondary">
          <BaseLink to={Routes.me.changePassword.toString()}>
            Changer de mot de passe
          </BaseLink>
        </Action>
      </Card.Content>
    </Card>
  )
}

function ManagedAnimalsCard() {
  const { currentUser, managedAnimalCount, managedAnimals } =
    useLoaderData<typeof loader>()
  const isManager = hasGroups(currentUser, [UserGroup.ANIMAL_MANAGER])

  return (
    <Card>
      <Card.Header>
        <Card.Title>
          {managedAnimalCount === 0
            ? "À votre charge"
            : managedAnimalCount > 1
              ? `${managedAnimalCount} animaux à votre charge`
              : "1 animal à votre charge"}
        </Card.Title>

        {managedAnimalCount > 0 ? (
          <Action asChild variant="text">
            <BaseLink
              to={{
                pathname: Routes.animals.toString(),
                search: AnimalSearchParams.format({
                  statuses: new Set(ACTIVE_ANIMAL_STATUS),
                  managersId: new Set([currentUser.id]),
                }),
              }}
            >
              Tout voir
            </BaseLink>
          </Action>
        ) : null}
      </Card.Header>

      <Card.Content hasHorizontalScroll={managedAnimalCount > 0}>
        {managedAnimalCount === 0 ? (
          <SimpleEmpty
            isCompact
            title="Aucun animal à votre charge"
            titleElementType="h3"
            message={
              isManager ? (
                "Les animaux que vous gérez s’afficheront ici."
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
          <ul className="flex">
            {managedAnimals.map((animal) => (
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
        )}
      </Card.Content>
    </Card>
  )
}

function NonActiveManagedAnimalsCard() {
  const { currentUser, nonActiveManagedAnimalCount, nonActiveManagedAnimals } =
    useLoaderData<typeof loader>()
  const isManager = hasGroups(currentUser, [UserGroup.ANIMAL_MANAGER])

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
                  managersId: new Set([currentUser.id]),
                }),
              }}
            >
              Tout voir
            </BaseLink>
          </Action>
        ) : null}
      </Card.Header>

      <Card.Content hasHorizontalScroll={nonActiveManagedAnimalCount > 0}>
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
          <ul className="flex">
            {nonActiveManagedAnimals.map((animal) => (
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
        )}
      </Card.Content>
    </Card>
  )
}
