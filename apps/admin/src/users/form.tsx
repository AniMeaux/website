import { FormDataDelegate } from "@animeaux/form-data"
import type { User } from "@animeaux/prisma"
import { UserGroup } from "@animeaux/prisma"
import { zu } from "@animeaux/zod-utils"
import type { SerializeFrom } from "@remix-run/node"
import type { FetcherWithComponents } from "@remix-run/react"
import { useEffect, useRef } from "react"

import { Action } from "#i/core/actions.js"
import { Form } from "#i/core/form-elements/form.js"
import { Input } from "#i/core/form-elements/input.js"
import {
  InputChoice,
  InputsChoices,
} from "#i/core/form-elements/input-choice.js"
import { PasswordInput } from "#i/core/form-elements/password-input.js"
import { RequiredStar } from "#i/core/form-elements/required-star.js"
import { Card } from "#i/core/layout/card.js"
import { Icon } from "#i/generated/icon.js"
import {
  GROUP_ICON,
  GROUP_TRANSLATION,
  SORTED_GROUPS,
} from "#i/users/groups.js"

export const ActionFormData = FormDataDelegate.create(
  zu.object({
    displayName: zu.string().trim().min(1, "Veuillez entrer un nom"),
    email: zu.string().email("Veuillez entrer un mail valide"),
    groups: zu.repeatable(
      zu
        .nativeEnum(UserGroup)
        .array()
        .min(1, "Veuillez choisir au moins 1 groupe"),
    ),
    temporaryPassword: zu.string(),
  }),
)

export function UserForm({
  defaultUser,
  fetcher,
  cancelFallbackTo,
}: {
  cancelFallbackTo: string
  defaultUser?: null | SerializeFrom<
    Pick<User, "displayName" | "email" | "groups">
  >
  fetcher: FetcherWithComponents<{
    errors?: zu.inferFlattenedErrors<typeof ActionFormData.schema>
  }>
}) {
  const isCreate = defaultUser == null
  const displayNameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const groupsRef = useRef<HTMLInputElement>(null)
  const temporaryPasswordRef = useRef<HTMLInputElement>(null)

  // Focus the first field having an error.
  useEffect(() => {
    if (fetcher.data?.errors != null) {
      if (fetcher.data.errors.formErrors.length > 0) {
        window.scrollTo({ top: 0 })
      } else if (fetcher.data.errors.fieldErrors.displayName != null) {
        displayNameRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.email != null) {
        emailRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.groups != null) {
        groupsRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.temporaryPassword != null) {
        temporaryPasswordRef.current?.focus()
      }
    }
  }, [fetcher.data?.errors])

  return (
    <Form asChild className="gap-4 md:max-w-190">
      <fetcher.Form method="POST" noValidate>
        <Form.Errors errors={fetcher.data?.errors?.formErrors} />

        <div className="flex w-full flex-col gap-3 md:gap-4">
          <Card>
            <Card.Header>
              <Card.Title>Compte</Card.Title>
            </Card.Header>

            <Card.Content>
              <Form.Row>
                <Form.Field>
                  <Form.Label htmlFor={ActionFormData.keys.displayName}>
                    Nom <RequiredStar />
                  </Form.Label>

                  <Input
                    ref={displayNameRef}
                    id={ActionFormData.keys.displayName}
                    type="text"
                    name={ActionFormData.keys.displayName}
                    defaultValue={defaultUser?.displayName}
                    hasError={
                      fetcher.data?.errors?.fieldErrors.displayName != null
                    }
                    aria-describedby="displayName-error"
                  />

                  {fetcher.data?.errors?.fieldErrors.displayName != null ? (
                    <Form.ErrorMessage id="displayName-error">
                      {fetcher.data.errors.fieldErrors.displayName}
                    </Form.ErrorMessage>
                  ) : null}
                </Form.Field>

                <Form.Field>
                  <Form.Label htmlFor={ActionFormData.keys.email}>
                    Mail <RequiredStar />
                  </Form.Label>

                  <Input
                    ref={emailRef}
                    id={ActionFormData.keys.email}
                    type="email"
                    name={ActionFormData.keys.email}
                    defaultValue={defaultUser?.email}
                    placeholder="jean@mail.com"
                    hasError={fetcher.data?.errors?.fieldErrors.email != null}
                    aria-describedby="email-error"
                  />

                  {fetcher.data?.errors?.fieldErrors.email != null ? (
                    <Form.ErrorMessage id="email-error">
                      {fetcher.data.errors.fieldErrors.email}
                    </Form.ErrorMessage>
                  ) : null}
                </Form.Field>
              </Form.Row>
            </Card.Content>
          </Card>

          <Card>
            <Card.Header>
              <Card.Title>
                <span id="groups-label">Groupes</span>
              </Card.Title>
            </Card.Header>

            <Card.Content>
              <Form.Field role="group" aria-labelledby="groups-label">
                {/* Columns are never narrower than the longest word. */}
                <InputsChoices className="grid grid-cols-1 min-[370px]:grid-cols-[repeat(2,minmax(min-content,1fr))] md:grid-cols-[repeat(3,minmax(min-content,1fr))]">
                  {SORTED_GROUPS.map((group, index) => (
                    <InputChoice.Root key={group}>
                      <InputChoice.Checkbox
                        ref={index === 0 ? groupsRef : null}
                        name={ActionFormData.keys.groups}
                        value={group}
                        defaultChecked={
                          defaultUser?.groups.includes(group) ||
                          (defaultUser == null && group === UserGroup.VOLUNTEER)
                        }
                        aria-describedby="groups-helper groups-error"
                      />

                      <InputChoice.Icon>
                        <Icon href={GROUP_ICON[group]} />
                      </InputChoice.Icon>

                      <InputChoice.Label>
                        {GROUP_TRANSLATION[group]}
                      </InputChoice.Label>
                    </InputChoice.Root>
                  ))}
                </InputsChoices>

                <Form.HelperMessage id="groups-helper">
                  Les groupes décident de ce que la personne voit. Plusieurs
                  choix possibles.
                </Form.HelperMessage>

                {fetcher.data?.errors?.fieldErrors.groups != null ? (
                  <Form.ErrorMessage id="groups-error">
                    {fetcher.data.errors.fieldErrors.groups}
                  </Form.ErrorMessage>
                ) : null}
              </Form.Field>
            </Card.Content>
          </Card>

          <Card>
            <Card.Header>
              <Card.Title>Mot de passe</Card.Title>
            </Card.Header>

            <Card.Content>
              <Form.Field>
                <Form.Label htmlFor={ActionFormData.keys.temporaryPassword}>
                  Mot de passe temporaire {isCreate ? <RequiredStar /> : null}
                </Form.Label>

                <PasswordInput
                  ref={temporaryPasswordRef}
                  id={ActionFormData.keys.temporaryPassword}
                  name={ActionFormData.keys.temporaryPassword}
                  placeholder={
                    isCreate ? undefined : "Laisser vide pour ne pas le changer"
                  }
                  hasError={
                    fetcher.data?.errors?.fieldErrors.temporaryPassword != null
                  }
                  aria-describedby={
                    fetcher.data?.errors?.fieldErrors.temporaryPassword != null
                      ? "password-error"
                      : "password-helper"
                  }
                />

                <Form.HelperMessage id="password-helper">
                  La personne le change à sa première connexion.
                </Form.HelperMessage>

                {fetcher.data?.errors?.fieldErrors.temporaryPassword != null ? (
                  <Form.ErrorMessage id="password-error">
                    {fetcher.data.errors.fieldErrors.temporaryPassword}
                  </Form.ErrorMessage>
                ) : null}
              </Form.Field>
            </Card.Content>
          </Card>
        </div>

        <Form.Actions>
          <Form.CancelAction fallbackTo={cancelFallbackTo} />

          <Action type="submit">
            {isCreate ? "Créer" : "Enregistrer"}
            <Action.Loader isLoading={fetcher.state !== "idle"} />
          </Action>
        </Form.Actions>
      </fetcher.Form>
    </Form>
  )
}
