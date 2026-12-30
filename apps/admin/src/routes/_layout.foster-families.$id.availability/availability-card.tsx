import { useFetcher, useLoaderData } from "@remix-run/react"
import { useEffect, useRef } from "react"

import { Action } from "#i/core/actions.js"
import { InlineHelper } from "#i/core/data-display/helper.js"
import { Form } from "#i/core/form-elements/form.js"
import { Card } from "#i/core/layout/card.js"
import { Separator } from "#i/core/layout/separator.js"
import { Routes, useBackIfPossible } from "#i/core/navigation.js"
import { formatAbsence } from "#i/foster-families/absences/absence.js"
import {
  AvailabilityField,
  EmergenciesField,
} from "#i/foster-families/availability-fields.js"

import type { action } from "./action.server.js"
import { ActionFormData } from "./action-form-data.js"
import type { loader } from "./loader.server.js"

export function AvailabilityCard() {
  const { fosterFamily } = useLoaderData<typeof loader>()
  const fetcher = useFetcher<typeof action>()
  const dateRef = useRef<HTMLInputElement>(null)
  const dateErrors =
    fetcher.data?.errors?.fieldErrors.availabilityExpirationDate

  useBackIfPossible({ fallbackRedirectTo: fetcher.data?.redirectTo })

  useEffect(() => {
    if (dateErrors != null) {
      dateRef.current?.focus()
    }
  }, [dateErrors])

  return (
    <Card className="w-full md:max-w-150">
      <Card.Header>
        <Card.Title>Disponibilité de {fosterFamily.displayName}</Card.Title>
      </Card.Header>

      <Card.Content>
        <Form asChild hasHeader>
          <fetcher.Form method="POST" noValidate>
            <input
              type="hidden"
              name={ActionFormData.keys.action}
              value="SET_AVAILABILITY"
            />

            <Form.Fields>
              <Form.Errors errors={fetcher.data?.errors?.formErrors} />

              {fosterFamily.absence?.isCurrent ? (
                <InlineHelper variant="warning" icon="icon-calendar-days-solid">
                  {fosterFamily.displayName} est absente{" "}
                  {formatAbsence(fosterFamily.absence)} et apparaît
                  indisponible. La disponibilité ci-dessous s’appliquera à son
                  retour.
                </InlineHelper>
              ) : null}

              <AvailabilityField
                dateRef={dateRef}
                defaultFosterFamily={fosterFamily}
                errors={dateErrors}
              />

              <Separator />

              <EmergenciesField defaultFosterFamily={fosterFamily} />
            </Form.Fields>

            <Form.Actions>
              <Form.CancelAction
                fallbackTo={Routes.fosterFamilies
                  .id(fosterFamily.id)
                  .toString()}
              />
              <Action type="submit">Enregistrer</Action>
            </Form.Actions>
          </fetcher.Form>
        </Form>
      </Card.Content>
    </Card>
  )
}
