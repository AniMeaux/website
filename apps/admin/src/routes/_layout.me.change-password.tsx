import { FormDataDelegate } from "@animeaux/form-data"
import { zu } from "@animeaux/zod-utils"
import type { ActionFunctionArgs, MetaFunction } from "@remix-run/node"
import { json } from "@remix-run/node"
import { useFetcher } from "@remix-run/react"
import { useEffect, useRef } from "react"

import { Action } from "#i/core/actions.js"
import { db } from "#i/core/db.server.js"
import { Form } from "#i/core/form-elements/form.js"
import { PasswordInput } from "#i/core/form-elements/password-input.js"
import { Card } from "#i/core/layout/card.js"
import { PageLayout } from "#i/core/layout/page.js"
import { Routes, useBackIfPossible } from "#i/core/navigation.js"
import { getPageTitle } from "#i/core/page-title.js"
import { Icon } from "#i/generated/icon.js"

export const meta: MetaFunction = () => {
  return [{ title: getPageTitle("Changer de mot de passe") }]
}

const ActionFormData = FormDataDelegate.create(
  zu.object({
    password: zu.string().min(1, "Veuillez entrer un mot de passe"),
  }),
)

type ActionData = {
  redirectTo?: string
  errors?: zu.inferFlattenedErrors<typeof ActionFormData.schema>
}

export async function action({ request }: ActionFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { id: true },
  })

  const formData = ActionFormData.safeParse(await request.formData())
  if (!formData.success) {
    return json<ActionData>(
      { errors: formData.error.flatten() },
      { status: 400 },
    )
  }

  await db.currentUser.updatePassword(currentUser.id, formData.data.password)

  return json<ActionData>({ redirectTo: Routes.me.toString() })
}

export default function Route() {
  const fetcher = useFetcher<typeof action>()
  useBackIfPossible({ fallbackRedirectTo: fetcher.data?.redirectTo })

  const passwordRef = useRef<HTMLInputElement>(null)

  // Focus the field if it has an error.
  useEffect(() => {
    if (fetcher.data?.errors != null) {
      if (fetcher.data.errors.formErrors.length > 0) {
        window.scrollTo({ top: 0 })
      } else if (fetcher.data.errors.fieldErrors.password != null) {
        passwordRef.current?.focus()
      }
    }
  }, [fetcher.data?.errors])

  return (
    <PageLayout.Root>
      <PageLayout.Content className="flex flex-col items-center">
        <Card className="w-full md:max-w-150">
          <Card.Header>
            <Card.Title>Changer de mot de passe</Card.Title>
          </Card.Header>

          <Card.Content>
            <Form asChild hasHeader>
              <fetcher.Form method="POST" noValidate>
                <Form.Fields>
                  <Form.Errors errors={fetcher.data?.errors?.formErrors} />

                  <Form.Field>
                    <Form.Label htmlFor={ActionFormData.keys.password}>
                      Nouveau mot de passe
                    </Form.Label>

                    <PasswordInput
                      autoFocus
                      ref={passwordRef}
                      id={ActionFormData.keys.password}
                      name={ActionFormData.keys.password}
                      autoComplete="new-password"
                      hasError={
                        fetcher.data?.errors?.fieldErrors.password != null
                      }
                      aria-describedby="password-error"
                      leftAdornment={
                        <PasswordInput.Adornment>
                          <Icon href="icon-lock-solid" />
                        </PasswordInput.Adornment>
                      }
                    />

                    {fetcher.data?.errors?.fieldErrors.password != null ? (
                      <Form.ErrorMessage id="password-error">
                        {fetcher.data.errors.fieldErrors.password}
                      </Form.ErrorMessage>
                    ) : null}
                  </Form.Field>
                </Form.Fields>

                <Form.Actions>
                  <Form.CancelAction fallbackTo={Routes.me.toString()} />

                  <Action type="submit">Enregistrer</Action>
                </Form.Actions>
              </fetcher.Form>
            </Form>
          </Card.Content>
        </Card>
      </PageLayout.Content>
    </PageLayout.Root>
  )
}
