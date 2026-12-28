import { joinReactNodes } from "@animeaux/core"
import { useLoaderData } from "@remix-run/react"

import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { Card } from "#i/core/layout/card.js"
import { Routes } from "#i/core/navigation.js"

import type { loader } from "./route.js"

export function FactCard({
  children,
  title,
  unknownLabels,
}: {
  children?: React.ReactNode
  title: string
  unknownLabels: string[]
}) {
  const { fosterFamily } = useLoaderData<typeof loader>()

  return (
    <Card>
      <Card.Header>
        <Card.Title>{title}</Card.Title>

        <Action asChild variant="text">
          <BaseLink
            to={Routes.fosterFamilies.id(fosterFamily.id).edit.toString()}
          >
            Modifier
          </BaseLink>
        </Action>
      </Card.Header>

      <Card.Content>
        {children}

        {unknownLabels.length > 0 ? (
          <p className="text-caption-default text-texte-secondaire">
            Inconnu : {unknownLabels.join(", ")}
          </p>
        ) : null}
      </Card.Content>
    </Card>
  )
}

export function StrongList({ values }: { values: string[] }) {
  return joinReactNodes(
    values.map((value) => (
      <strong key={value} className="text-body-emphasis">
        {value}
      </strong>
    )),
    ", ",
  )
}
