import type { zu } from "@animeaux/zod-utils"
import type { FetcherWithComponents } from "@remix-run/react"
import { useEffect } from "react"

import type { ActionFormData, DefaultHealth } from "#i/animals/health/fields.js"
import { HealthFields } from "#i/animals/health/fields.js"
import { Action } from "#i/core/actions.js"
import { Form } from "#i/core/form-elements/form.js"

export function AnimalHealthForm({
  defaultAnimal,
  fetcher,
  leaveAction,
}: {
  leaveAction: React.ReactNode
  defaultAnimal: DefaultHealth
  fetcher: FetcherWithComponents<{
    errors?: zu.inferFlattenedErrors<typeof ActionFormData.schema>
  }>
}) {
  const errors = fetcher.data?.errors

  useEffect(() => {
    if (errors != null && errors.formErrors.length > 0) {
      window.scrollTo({ top: 0 })
    }
  }, [errors])

  return (
    <Form asChild hasHeader>
      <fetcher.Form method="POST" noValidate>
        <Form.Fields>
          <Form.Errors errors={errors?.formErrors} />
          <HealthFields defaultAnimal={defaultAnimal} errors={errors} />
        </Form.Fields>

        <Form.Actions>
          {leaveAction}
          <Action type="submit">Enregistrer</Action>
        </Form.Actions>
      </fetcher.Form>
    </Form>
  )
}
