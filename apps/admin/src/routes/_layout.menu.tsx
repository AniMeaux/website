import type { LoaderFunctionArgs, MetaFunction } from "@remix-run/node"
import { json } from "@remix-run/node"
import { useLoaderData } from "@remix-run/react"

import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { db } from "#i/core/db.server.js"
import { Card } from "#i/core/layout/card.js"
import { getMobileNavigationItems } from "#i/core/layout/navigation-items.js"
import { PageLayout } from "#i/core/layout/page.js"
import { Routes } from "#i/core/navigation.js"
import { getPageTitle } from "#i/core/page-title.js"
import { LogoutForm } from "#i/current-user/logout-form.js"
import { Icon } from "#i/generated/icon.js"

export async function loader({ request }: LoaderFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { displayName: true, groups: true },
  })

  return json({ currentUser })
}

export const meta: MetaFunction = () => {
  return [{ title: getPageTitle("Menu") }]
}

export default function Route() {
  return (
    <PageLayout.Root>
      <PageLayout.Content className="flex flex-col gap-3 md:gap-5">
        <h1 className="text-title-hero-large">Menu</h1>

        <CardNavigation />
        <CardCurrentUser />
      </PageLayout.Content>
    </PageLayout.Root>
  )
}

function CardNavigation() {
  const { currentUser } = useLoaderData<typeof loader>()
  const { others } = getMobileNavigationItems(currentUser)

  if (others.length === 0) {
    return null
  }

  return (
    <Card>
      <nav className="flex flex-col p-5">
        {others.map((item) => (
          <BaseLink
            key={item.to}
            to={item.to}
            className="grid min-h-14 grid-cols-[auto_minmax(0px,1fr)_auto] items-center gap-3 border-t border-bordure-ligne transition-colors ease-in-out first:border-t-0 hover:text-texte-lien focus-visible:focus-ring"
          >
            <Icon href={item.icon} className="icon-5" />
            <span className="text-body-emphasis">{item.label}</span>
            <Icon
              href="icon-angle-right-solid"
              className="icon-4 text-texte-secondaire"
            />
          </BaseLink>
        ))}
      </nav>
    </Card>
  )
}

function CardCurrentUser() {
  const { currentUser } = useLoaderData<typeof loader>()

  return (
    <Card>
      <Card.Header>
        <Card.Title>{currentUser.displayName}</Card.Title>
      </Card.Header>

      <Card.Content>
        <div className="flex flex-wrap gap-3">
          <Action asChild variant="text">
            <BaseLink to={Routes.me.toString()}>Mon profil</BaseLink>
          </Action>

          <LogoutForm className="flex">
            <Action type="submit" variant="text">
              Se déconnecter
            </Action>
          </LogoutForm>
        </div>
      </Card.Content>
    </Card>
  )
}
