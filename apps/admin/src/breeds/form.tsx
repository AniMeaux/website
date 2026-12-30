import { FormDataDelegate } from "@animeaux/form-data"
import type { Breed } from "@animeaux/prisma"
import { Species } from "@animeaux/prisma"
import { zu } from "@animeaux/zod-utils"
import type { SerializeFrom } from "@remix-run/node"
import type { FetcherWithComponents } from "@remix-run/react"
import { useEffect, useRef } from "react"

import {
  SORTED_SPECIES,
  SPECIES_ICON,
  SPECIES_TRANSLATION,
} from "#i/animals/species.js"
import { Action } from "#i/core/actions.js"
import { Form } from "#i/core/form-elements/form.js"
import { Input } from "#i/core/form-elements/input.js"
import {
  RadioInput,
  RadioInputList,
} from "#i/core/form-elements/input-choice.js"
import { RequiredStar } from "#i/core/form-elements/required-star.js"
import { Card } from "#i/core/layout/card.js"
import { Icon } from "#i/generated/icon.js"

export const ActionFormData = FormDataDelegate.create(
  zu.object({
    name: zu.string().trim().min(1, "Veuillez entrer un nom"),
    species: zu.nativeEnum(Species, {
      required_error: "Veuillez choisir une espèce",
    }),
  }),
)

export function BreedForm({
  defaultBreed,
  fetcher,
  animalCount = 0,
  cancelFallbackTo,
}: {
  /** Number of animals the change applies to. */
  animalCount?: number
  cancelFallbackTo: string
  defaultBreed?: SerializeFrom<Pick<Breed, "name" | "species">>
  fetcher: FetcherWithComponents<{
    errors?: zu.inferFlattenedErrors<typeof ActionFormData.schema>
  }>
}) {
  const isCreate = defaultBreed == null
  const nameRef = useRef<HTMLInputElement>(null)
  const speciesRef = useRef<HTMLInputElement>(null)

  // Focus the first field having an error.
  useEffect(() => {
    if (fetcher.data?.errors != null) {
      if (fetcher.data.errors.formErrors.length > 0) {
        window.scrollTo({ top: 0 })
      } else if (fetcher.data.errors.fieldErrors.name != null) {
        nameRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.species != null) {
        speciesRef.current?.focus()
      }
    }
  }, [fetcher.data?.errors])

  return (
    <Form asChild className="gap-3! md:max-w-190 md:gap-5!">
      <fetcher.Form method="POST" noValidate>
        <Form.Errors errors={fetcher.data?.errors?.formErrors} />

        <Card className="w-full">
          <Card.Content>
            <Form.Fields className="gap-3">
              <Form.Field>
                <Form.Label htmlFor={ActionFormData.keys.name}>
                  Nom <RequiredStar />
                </Form.Label>

                <Input
                  ref={nameRef}
                  id={ActionFormData.keys.name}
                  type="text"
                  name={ActionFormData.keys.name}
                  defaultValue={defaultBreed?.name}
                  hasError={fetcher.data?.errors?.fieldErrors.name != null}
                  aria-describedby="name-error"
                />

                {fetcher.data?.errors?.fieldErrors.name != null ? (
                  <Form.ErrorMessage id="name-error">
                    {fetcher.data.errors.fieldErrors.name}
                  </Form.ErrorMessage>
                ) : null}
              </Form.Field>

              <Form.Field role="radiogroup" aria-labelledby="species-label">
                <Form.Label id="species-label">
                  Espèce <RequiredStar />
                </Form.Label>

                <RadioInputList>
                  {SORTED_SPECIES.map((species, index) => (
                    <RadioInput
                      ref={index === 0 ? speciesRef : null}
                      key={species}
                      icon={<Icon href={SPECIES_ICON[species]} />}
                      label={SPECIES_TRANSLATION[species]}
                      name={ActionFormData.keys.species}
                      value={species}
                      defaultChecked={defaultBreed?.species === species}
                      aria-describedby="species-error"
                    />
                  ))}
                </RadioInputList>

                {fetcher.data?.errors?.fieldErrors.species != null ? (
                  <Form.ErrorMessage id="species-error">
                    {fetcher.data.errors.fieldErrors.species}
                  </Form.ErrorMessage>
                ) : null}
              </Form.Field>

              {animalCount > 0 ? (
                <Form.HelperMessage>
                  {animalCount > 1
                    ? `Le changement s’applique aux ${animalCount} animaux de cette race.`
                    : "Le changement s’applique à l’animal de cette race."}
                </Form.HelperMessage>
              ) : null}
            </Form.Fields>
          </Card.Content>
        </Card>

        <Form.Actions className="px-4 md:px-0">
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
