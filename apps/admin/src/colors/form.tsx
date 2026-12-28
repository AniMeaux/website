import { FormDataDelegate } from "@animeaux/form-data"
import type { Color } from "@animeaux/prisma"
import { zu } from "@animeaux/zod-utils"
import type { SerializeFrom } from "@remix-run/node"
import type { FetcherWithComponents } from "@remix-run/react"
import { useEffect, useRef } from "react"

import { Action } from "#i/core/actions.js"
import { Form } from "#i/core/form-elements/form.js"
import { Input } from "#i/core/form-elements/input.js"
import { RequiredStar } from "#i/core/form-elements/required-star.js"
import { Icon } from "#i/generated/icon.js"

export const ActionFormData = FormDataDelegate.create(
  zu.object({
    name: zu.string().trim().min(1, "Veuillez entrer un nom"),
  }),
)

export function ColorForm({
  defaultColor,
  fetcher,
  cancelFallbackTo,
}: {
  cancelFallbackTo: string
  defaultColor?: SerializeFrom<Pick<Color, "name">>
  fetcher: FetcherWithComponents<{
    errors?: zu.inferFlattenedErrors<typeof ActionFormData.schema>
  }>
}) {
  const isCreate = defaultColor == null
  const nameRef = useRef<HTMLInputElement>(null)

  // Focus the first field having an error.
  useEffect(() => {
    if (fetcher.data?.errors != null) {
      if (fetcher.data.errors.formErrors.length > 0) {
        window.scrollTo({ top: 0 })
      } else if (fetcher.data.errors.fieldErrors.name != null) {
        nameRef.current?.focus()
      }
    }
  }, [fetcher.data?.errors])

  return (
    <Form asChild hasHeader>
      <fetcher.Form method="POST" noValidate>
        <Form.Fields>
          <Form.Errors errors={fetcher.data?.errors?.formErrors} />

          <Form.Field>
            <Form.Label htmlFor={ActionFormData.keys.name}>
              Nom <RequiredStar />
            </Form.Label>

            <Input
              ref={nameRef}
              id={ActionFormData.keys.name}
              type="text"
              name={ActionFormData.keys.name}
              defaultValue={defaultColor?.name}
              hasError={fetcher.data?.errors?.fieldErrors.name != null}
              aria-describedby="name-error"
              leftAdornment={
                <Input.Adornment>
                  <Icon href="icon-palette-solid" />
                </Input.Adornment>
              }
            />

            {fetcher.data?.errors?.fieldErrors.name != null ? (
              <Form.ErrorMessage id="name-error">
                {fetcher.data.errors.fieldErrors.name}
              </Form.ErrorMessage>
            ) : null}
          </Form.Field>
        </Form.Fields>

        <Form.Actions>
          <Form.CancelAction fallbackTo={cancelFallbackTo} />

          <Action type="submit">{isCreate ? "Créer" : "Enregistrer"}</Action>
        </Form.Actions>
      </fetcher.Form>
    </Form>
  )
}
