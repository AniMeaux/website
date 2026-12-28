import { useFetcher, useLoaderData } from "@remix-run/react"

import { Card } from "#i/core/layout/card.js"
import { Routes, useBackIfPossible, useRouteId } from "#i/core/navigation.js"
import { FosterFamilyForm } from "#i/foster-families/form.js"

import type { action } from "./action.server.js"
import type { loader } from "./loader.server.js"

export function CardForm() {
  const id = useRouteId()
  const { fosterFamily } = useLoaderData<typeof loader>()
  const fetcher = useFetcher<typeof action>()

  useBackIfPossible({ fallbackRedirectTo: fetcher.data?.redirectTo })

  return (
    <Card className="w-full md:max-w-150">
      <Card.Header>
        <Card.Title>Modifier {fosterFamily.displayName}</Card.Title>
      </Card.Header>

      <Card.Content>
        <FosterFamilyForm
          cancelFallbackTo={Routes.fosterFamilies.id(id).toString()}
          defaultFosterFamily={fosterFamily}
          fetcher={fetcher}
        />
      </Card.Content>
    </Card>
  )
}
