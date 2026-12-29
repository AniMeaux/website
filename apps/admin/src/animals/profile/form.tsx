import { FormDataDelegate } from "@animeaux/form-data"
import type { AnimalDraft, Breed, Color } from "@animeaux/prisma"
import { Gender, Species } from "@animeaux/prisma"
import { zu } from "@animeaux/zod-utils"
import type { SerializeFrom } from "@remix-run/node"
import type { FetcherWithComponents } from "@remix-run/react"
import { useLocation } from "@remix-run/react"
import { useEffect, useRef, useState } from "react"

import {
  AGREEMENT_TRANSLATION,
  agreementFromBoolean,
  agreementToBoolean,
  AgreementValue,
  SORTED_AGREEMENTS,
} from "#i/animals/agreements.js"
import {
  GENDER_ICON,
  GENDER_TRANSLATION,
  SORTED_GENDERS,
} from "#i/animals/gender.js"
import {
  SORTED_SPECIES,
  SPECIES_ICON,
  SPECIES_TRANSLATION,
} from "#i/animals/species.js"
import type { ColorAppearance } from "#i/colors/appearance.js"
import { Action } from "#i/core/actions.js"
import { toIsoDateValue } from "#i/core/dates.js"
import { Form } from "#i/core/form-elements/form.js"
import { Input } from "#i/core/form-elements/input.js"
import {
  RadioInput,
  RadioInputList,
} from "#i/core/form-elements/input-choice.js"
import { RequiredStar } from "#i/core/form-elements/required-star.js"
import { Textarea } from "#i/core/form-elements/textarea.js"
import { Separator } from "#i/core/layout/separator.js"
import { Icon } from "#i/generated/icon.js"
import { BreedInput } from "#i/routes/resources.breed/input.js"
import { ColorInput } from "#i/routes/resources.color/input.js"

export const ActionFormData = FormDataDelegate.create(
  zu.object({
    alias: zu.string().trim(),
    birthdate: zu.coerce.date({
      // An empty value is coerced to an invalid date, which is not covered by
      // `required_error` nor `invalid_type_error`.
      errorMap: () => ({ message: "Veuillez entrer une date valide" }),
    }),
    breedId: zu.string().uuid().optional(),
    colorId: zu.string().uuid().optional(),
    description: zu.string().trim(),
    gender: zu.nativeEnum(Gender, {
      required_error: "Veuillez choisir un genre",
    }),
    iCadNumber: zu.string().transform((value) => value.replace(/\s+/g, "")),
    isOkCats: zu
      .nativeEnum(AgreementValue, {
        required_error: "Veuillez choisir une option",
      })
      .transform(agreementToBoolean),
    isOkChildren: zu
      .nativeEnum(AgreementValue, {
        required_error: "Veuillez choisir une option",
      })
      .transform(agreementToBoolean),
    isOkDogs: zu
      .nativeEnum(AgreementValue, {
        required_error: "Veuillez choisir une option",
      })
      .transform(agreementToBoolean),
    name: zu.string().trim().min(1, "Veuillez entrer un nom"),
    species: zu.nativeEnum(Species, {
      required_error: "Veuillez choisir une espèce",
    }),
  }),
)

export function AnimalProfileForm({
  isCreate = false,
  defaultAnimal,
  fetcher,
  leaveAction,
}: {
  /** "Annuler" or "Retour", displayed on the left of the submit action. */
  leaveAction: React.ReactNode
  isCreate?: boolean
  defaultAnimal?: null | SerializeFrom<
    Pick<
      AnimalDraft,
      | "alias"
      | "birthdate"
      | "description"
      | "gender"
      | "iCadNumber"
      | "isOkCats"
      | "isOkChildren"
      | "isOkDogs"
      | "name"
      | "species"
    > & {
      breed?: null | Pick<Breed, "id" | "name">
      color?: null | (ColorAppearance & Pick<Color, "id" | "name">)
    }
  >
  fetcher: FetcherWithComponents<{
    errors?: zu.inferFlattenedErrors<typeof ActionFormData.schema>
  }>
}) {
  const [speciesState, setSpeciesState] = useState(defaultAnimal?.species)

  const speciesRef = useRef<HTMLInputElement>(null)
  const nameRef = useRef<HTMLInputElement>(null)
  const birthdateRef = useRef<HTMLInputElement>(null)
  const genderRef = useRef<HTMLInputElement>(null)
  const breedRef = useRef<HTMLButtonElement>(null)
  const colorRef = useRef<HTMLButtonElement>(null)
  const isOkCatsRef = useRef<HTMLInputElement>(null)
  const isOkChildrenRef = useRef<HTMLInputElement>(null)
  const isOkDogsRef = useRef<HTMLInputElement>(null)
  const descriptionRef = useRef<HTMLTextAreaElement>(null)

  // Focus the first field having an error.
  useEffect(() => {
    if (fetcher.data?.errors != null) {
      if (fetcher.data.errors.formErrors.length > 0) {
        window.scrollTo({ top: 0 })
      } else if (fetcher.data.errors.fieldErrors.species != null) {
        speciesRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.name != null) {
        nameRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.birthdate != null) {
        birthdateRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.gender != null) {
        genderRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.breedId != null) {
        breedRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.colorId != null) {
        colorRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.isOkCats != null) {
        isOkCatsRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.isOkDogs != null) {
        isOkDogsRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.isOkChildren != null) {
        isOkChildrenRef.current?.focus()
      }
    }
  }, [fetcher.data?.errors])

  const { hash } = useLocation()
  useEffect(() => {
    if (hash === `#${ActionFormData.keys.description}`) {
      descriptionRef.current?.focus()
    }
  }, [hash])

  return (
    <Form asChild hasHeader>
      <fetcher.Form method="POST" noValidate>
        <Form.Fields>
          <Form.Errors errors={fetcher.data?.errors?.formErrors} />

          <Form.Field>
            <Form.Label>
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
                  checked={speciesState === species}
                  onChange={() => setSpeciesState(species)}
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

          <Form.Row>
            <Form.Field>
              <Form.Label htmlFor={ActionFormData.keys.name}>
                Nom <RequiredStar />
              </Form.Label>

              <Input
                ref={nameRef}
                id={ActionFormData.keys.name}
                type="text"
                name={ActionFormData.keys.name}
                defaultValue={defaultAnimal?.name ?? undefined}
                hasError={fetcher.data?.errors?.fieldErrors.name != null}
                aria-describedby="name-error"
                leftAdornment={
                  speciesState != null ? (
                    <Input.Adornment>
                      <Icon href={SPECIES_ICON[speciesState]} />
                    </Input.Adornment>
                  ) : null
                }
              />

              {fetcher.data?.errors?.fieldErrors.name != null ? (
                <Form.ErrorMessage id="name-error">
                  {fetcher.data.errors.fieldErrors.name}
                </Form.ErrorMessage>
              ) : null}
            </Form.Field>

            <Form.Field>
              <Form.Label htmlFor={ActionFormData.keys.alias}>Alias</Form.Label>

              <Input
                id={ActionFormData.keys.alias}
                type="text"
                name={ActionFormData.keys.alias}
                defaultValue={defaultAnimal?.alias ?? undefined}
                leftAdornment={
                  <Input.Adornment>
                    <Icon href="icon-comment-solid" />
                  </Input.Adornment>
                }
              />
            </Form.Field>
          </Form.Row>

          <Form.Field>
            <Form.Label htmlFor={ActionFormData.keys.birthdate}>
              Date de naissance <RequiredStar />
            </Form.Label>

            <Input
              ref={birthdateRef}
              id={ActionFormData.keys.birthdate}
              type="date"
              name={ActionFormData.keys.birthdate}
              defaultValue={toIsoDateValue(defaultAnimal?.birthdate)}
              hasError={fetcher.data?.errors?.fieldErrors.birthdate != null}
              aria-describedby="birthdate-error"
              leftAdornment={
                <Input.Adornment>
                  <Icon href="icon-calendar-days-solid" />
                </Input.Adornment>
              }
            />

            {fetcher.data?.errors?.fieldErrors.birthdate != null ? (
              <Form.ErrorMessage id="birthdate-error">
                {fetcher.data.errors.fieldErrors.birthdate}
              </Form.ErrorMessage>
            ) : null}
          </Form.Field>

          <Form.Field>
            <Form.Label>
              Genre <RequiredStar />
            </Form.Label>

            <RadioInputList>
              {SORTED_GENDERS.map((gender, index) => (
                <RadioInput
                  ref={index === 0 ? genderRef : null}
                  key={gender}
                  icon={<Icon href={GENDER_ICON[gender].solid} />}
                  label={GENDER_TRANSLATION[gender]}
                  name={ActionFormData.keys.gender}
                  value={gender}
                  defaultChecked={defaultAnimal?.gender === gender}
                  aria-describedby="gender-error"
                />
              ))}
            </RadioInputList>

            {fetcher.data?.errors?.fieldErrors.gender != null ? (
              <Form.ErrorMessage id="gender-error">
                {fetcher.data.errors.fieldErrors.gender}
              </Form.ErrorMessage>
            ) : null}
          </Form.Field>

          <Separator />

          <Form.Field>
            <Form.Label htmlFor={ActionFormData.keys.iCadNumber}>
              Numéro I-CAD
            </Form.Label>

            <Input
              id={ActionFormData.keys.iCadNumber}
              type="text"
              name={ActionFormData.keys.iCadNumber}
              defaultValue={defaultAnimal?.iCadNumber ?? undefined}
              leftAdornment={
                <Input.Adornment>
                  <Icon href="icon-fingerprint-solid" />
                </Input.Adornment>
              }
            />
          </Form.Field>

          <Separator />

          <Form.Row>
            <Form.Field>
              <Form.Label>Race</Form.Label>

              <BreedInput
                ref={breedRef}
                name={ActionFormData.keys.breedId}
                defaultValue={defaultAnimal?.breed}
                species={speciesState}
                hasError={fetcher.data?.errors?.fieldErrors.breedId != null}
                aria-describedby="breedId-error"
              />

              {fetcher.data?.errors?.fieldErrors.breedId != null ? (
                <Form.ErrorMessage id="breedId-error">
                  {fetcher.data.errors.fieldErrors.breedId}
                </Form.ErrorMessage>
              ) : null}
            </Form.Field>

            <Form.Field>
              <Form.Label>Couleur</Form.Label>

              <ColorInput
                ref={colorRef}
                name={ActionFormData.keys.colorId}
                defaultValue={defaultAnimal?.color}
                hasError={fetcher.data?.errors?.fieldErrors.colorId != null}
                aria-describedby="colorId-error"
              />

              {fetcher.data?.errors?.fieldErrors.colorId != null ? (
                <Form.ErrorMessage id="colorId-error">
                  {fetcher.data.errors.fieldErrors.colorId}
                </Form.ErrorMessage>
              ) : null}
            </Form.Field>
          </Form.Row>

          <Separator />

          <Form.Field>
            <Form.Label>
              Ok chats <RequiredStar />
            </Form.Label>

            <RadioInputList>
              {SORTED_AGREEMENTS.map((agreement, index) => (
                <RadioInput
                  ref={index === 0 ? isOkCatsRef : null}
                  key={agreement}
                  label={AGREEMENT_TRANSLATION[agreement]}
                  name={ActionFormData.keys.isOkCats}
                  value={agreement}
                  defaultChecked={
                    agreementFromBoolean(defaultAnimal?.isOkCats ?? null) ===
                    agreement
                  }
                  aria-describedby="isOkCats-error"
                />
              ))}
            </RadioInputList>

            {fetcher.data?.errors?.fieldErrors.isOkCats != null ? (
              <Form.ErrorMessage id="isOkCats-error">
                {fetcher.data.errors.fieldErrors.isOkCats}
              </Form.ErrorMessage>
            ) : null}
          </Form.Field>

          <Form.Field>
            <Form.Label>
              Ok chiens <RequiredStar />
            </Form.Label>

            <RadioInputList>
              {SORTED_AGREEMENTS.map((agreement, index) => (
                <RadioInput
                  ref={index === 0 ? isOkDogsRef : null}
                  key={agreement}
                  label={AGREEMENT_TRANSLATION[agreement]}
                  name={ActionFormData.keys.isOkDogs}
                  value={agreement}
                  defaultChecked={
                    agreementFromBoolean(defaultAnimal?.isOkDogs ?? null) ===
                    agreement
                  }
                  aria-describedby="isOkDogs-error"
                />
              ))}
            </RadioInputList>

            {fetcher.data?.errors?.fieldErrors.isOkDogs != null ? (
              <Form.ErrorMessage id="isOkDogs-error">
                {fetcher.data.errors.fieldErrors.isOkDogs}
              </Form.ErrorMessage>
            ) : null}
          </Form.Field>

          <Form.Field>
            <Form.Label>
              Ok enfants <RequiredStar />
            </Form.Label>

            <RadioInputList>
              {SORTED_AGREEMENTS.map((agreement, index) => (
                <RadioInput
                  ref={index === 0 ? isOkChildrenRef : null}
                  key={agreement}
                  label={AGREEMENT_TRANSLATION[agreement]}
                  name={ActionFormData.keys.isOkChildren}
                  value={agreement}
                  defaultChecked={
                    agreementFromBoolean(
                      defaultAnimal?.isOkChildren ?? null,
                    ) === agreement
                  }
                  aria-describedby="isOkChildren-error"
                />
              ))}
            </RadioInputList>

            {fetcher.data?.errors?.fieldErrors.isOkChildren != null ? (
              <Form.ErrorMessage id="isOkChildren-error">
                {fetcher.data.errors.fieldErrors.isOkChildren}
              </Form.ErrorMessage>
            ) : null}
          </Form.Field>

          <Separator />

          <Form.Field>
            <Form.Label htmlFor={ActionFormData.keys.description}>
              Description publique
            </Form.Label>

            <Textarea
              ref={descriptionRef}
              id={ActionFormData.keys.description}
              name={ActionFormData.keys.description}
              defaultValue={defaultAnimal?.description ?? undefined}
              rows={5}
            />
          </Form.Field>
        </Form.Fields>

        <Form.Actions>
          {leaveAction}

          <Action type="submit">{isCreate ? "Suivant" : "Enregistrer"}</Action>
        </Form.Actions>
      </fetcher.Form>
    </Form>
  )
}
