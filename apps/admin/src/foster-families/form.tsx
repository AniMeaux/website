import { FormDataDelegate } from "@animeaux/form-data"
import type { FosterFamily, User } from "@animeaux/prisma"
import {
  FosterFamilyAvailability,
  FosterFamilyGarden,
  FosterFamilyHousing,
  FosterFamilyPreVisitType,
  Species,
} from "@animeaux/prisma"
import { zu } from "@animeaux/zod-utils"
import type { SerializeFrom } from "@remix-run/node"
import type { FetcherWithComponents } from "@remix-run/react"
import { useLocation } from "@remix-run/react"
import { DateTime } from "luxon"
import { useEffect, useRef, useState } from "react"

import {
  SORTED_SPECIES,
  SPECIES_ICON,
  SPECIES_TRANSLATION,
} from "#i/animals/species.js"
import { Action } from "#i/core/actions.js"
import { toIsoDateValue } from "#i/core/dates.js"
import { Form } from "#i/core/form-elements/form.js"
import { Input } from "#i/core/form-elements/input.js"
import {
  CheckboxInput,
  CheckboxInputList,
  RadioInput,
  RadioInputList,
} from "#i/core/form-elements/input-choice.js"
import { RequiredStar } from "#i/core/form-elements/required-star.js"
import { Textarea } from "#i/core/form-elements/textarea.js"
import { Separator } from "#i/core/layout/separator.js"
import {
  AVAILABILITY_TRANSLATION,
  SORTED_AVAILABILITIES,
} from "#i/foster-families/availability.js"
import {
  GARDEN_TRANSLATION,
  HOUSING_TRANSLATION,
  SORTED_GARDEN,
  SORTED_HOUSING,
} from "#i/foster-families/housing.js"
import {
  PRE_VISIT_TYPE_TRANSLATION,
  SORTED_PRE_VISIT_TYPES,
} from "#i/foster-families/pre-visit.js"
import { Icon } from "#i/generated/icon.js"
import { PreVisitAuthorInput } from "#i/routes/resources.pre-visit-author/input.js"

const actionSchema = zu.object({
  address: zu.string().trim().min(1, "Veuillez entrer une adresse"),
  availability: zu.nativeEnum(FosterFamilyAvailability),
  availabilityExpirationDate: zu.text(
    zu.coerce
      .date({ invalid_type_error: "Veuillez entrer une date valide" })
      .optional(),
  ),
  city: zu.string().trim().min(1, "Veuillez choisir une ville"),
  comments: zu.string().trim(),
  displayName: zu.string().trim().min(1, "Veuillez entrer un nom"),
  email: zu.string().email("Veuillez entrer un email valide"),
  emergencies: zu.enum(["YES", "NO"]),
  garden: zu.nativeEnum(FosterFamilyGarden),
  housing: zu.nativeEnum(FosterFamilyHousing),
  phone: zu
    .string()
    .trim()
    .regex(/^\+?[\s\d]+$/, "Veuillez entrer un numéro de téléphone valide"),
  preVisitDate: zu.text(
    zu.coerce
      .date({ invalid_type_error: "Veuillez entrer une date valide" })
      .optional(),
  ),
  preVisitExternalName: zu.string().trim().optional(),
  preVisitType: zu.nativeEnum(FosterFamilyPreVisitType).optional(),
  preVisitUserId: zu.string().uuid().optional(),
  speciesAlreadyPresent: zu.repeatable(zu.nativeEnum(Species).array()),
  speciesToHost: zu.repeatable(zu.nativeEnum(Species).array()),
  zipCode: zu
    .string()
    .trim()
    .regex(/^\d{5}$/, "Veuillez entrer un code postal valide"),
})

export const ActionFormData = FormDataDelegate.create(actionSchema)

export const ActionFormDataForUpdate = FormDataDelegate.create(
  actionSchema.omit({ availability: true }).extend({
    availability: actionSchema.shape.availability.optional(),
  }),
)

type DefaultFosterFamily = null | SerializeFrom<
  Pick<
    FosterFamily,
    | "address"
    | "emergencies"
    | "availability"
    | "availabilityExpirationDate"
    | "city"
    | "comments"
    | "displayName"
    | "email"
    | "garden"
    | "housing"
    | "isBanned"
    | "phone"
    | "preVisitDate"
    | "preVisitExternalName"
    | "preVisitType"
    | "speciesAlreadyPresent"
    | "speciesToHost"
    | "zipCode"
  > & {
    preVisitUser?: null | Pick<User, "id" | "displayName">
  }
>

export function FosterFamilyForm({
  defaultFosterFamily,
  fetcher,
  cancelFallbackTo,
}: {
  cancelFallbackTo: string
  defaultFosterFamily?: DefaultFosterFamily
  fetcher: FetcherWithComponents<{
    errors?:
      | zu.inferFlattenedErrors<typeof ActionFormData.schema>
      | zu.inferFlattenedErrors<typeof ActionFormDataForUpdate.schema>
  }>
}) {
  const isCreate = defaultFosterFamily == null
  const addressRef = useRef<HTMLInputElement>(null)
  const availabilityDateRef = useRef<HTMLInputElement>(null)
  const cityRef = useRef<HTMLInputElement>(null)
  const commentsRef = useRef<HTMLTextAreaElement>(null)
  const displayNameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)
  const phoneRef = useRef<HTMLInputElement>(null)
  const preVisitDateRef = useRef<HTMLInputElement>(null)
  const speciesToHostRef = useRef<HTMLInputElement>(null)
  const zipCodeRef = useRef<HTMLInputElement>(null)

  // Focus the first field having an error.
  useEffect(() => {
    if (fetcher.data?.errors != null) {
      if (fetcher.data.errors.formErrors.length > 0) {
        window.scrollTo({ top: 0 })
      } else if (fetcher.data.errors.fieldErrors.displayName != null) {
        displayNameRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.phone != null) {
        phoneRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.email != null) {
        emailRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.address != null) {
        addressRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.zipCode != null) {
        zipCodeRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.city != null) {
        cityRef.current?.focus()
      } else if (
        fetcher.data.errors.fieldErrors.availabilityExpirationDate != null
      ) {
        availabilityDateRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.speciesToHost != null) {
        speciesToHostRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.preVisitDate != null) {
        preVisitDateRef.current?.focus()
      }
    }
  }, [fetcher.data?.errors])

  const { hash } = useLocation()
  useEffect(() => {
    const key = hash.replace("#", "")
    if (key === ActionFormData.keys.comments) {
      commentsRef.current?.focus()
    }
  }, [hash])

  const [availabilityState, setAvailabilityState] = useState(
    defaultFosterFamily?.availability ?? FosterFamilyAvailability.UNKNOWN,
  )

  const [availabilityExpirationDateState, setAvailabilityExpirationDateState] =
    useState(toIsoDateValue(defaultFosterFamily?.availabilityExpirationDate))

  const [preVisitDateState, setPreVisitDateState] = useState(
    toIsoDateValue(defaultFosterFamily?.preVisitDate),
  )

  return (
    <Form asChild hasHeader>
      <fetcher.Form method="POST" noValidate>
        <Form.Fields>
          <Form.Errors errors={fetcher.data?.errors?.formErrors} />

          <Form.Field>
            <Form.Label htmlFor={ActionFormData.keys.displayName}>
              Nom <RequiredStar />
            </Form.Label>

            <Input
              ref={displayNameRef}
              id={ActionFormData.keys.displayName}
              type="text"
              name={ActionFormData.keys.displayName}
              defaultValue={defaultFosterFamily?.displayName}
              hasError={fetcher.data?.errors?.fieldErrors.displayName != null}
              aria-describedby="displayName-error"
              leftAdornment={
                <Input.Adornment>
                  <Icon href="icon-user-solid" />
                </Input.Adornment>
              }
            />

            {fetcher.data?.errors?.fieldErrors.displayName != null ? (
              <Form.ErrorMessage id="displayName-error">
                {fetcher.data.errors.fieldErrors.displayName}
              </Form.ErrorMessage>
            ) : null}
          </Form.Field>

          <Separator />

          <Form.Field>
            <Form.Label htmlFor={ActionFormData.keys.phone}>
              Téléphone <RequiredStar />
            </Form.Label>

            <Input
              ref={phoneRef}
              id={ActionFormData.keys.phone}
              type="tel"
              name={ActionFormData.keys.phone}
              defaultValue={defaultFosterFamily?.phone}
              placeholder="+33612345678"
              hasError={fetcher.data?.errors?.fieldErrors.phone != null}
              aria-describedby="phone-error"
              leftAdornment={
                <Input.Adornment>
                  <Icon href="icon-phone-solid" />
                </Input.Adornment>
              }
            />

            {fetcher.data?.errors?.fieldErrors.phone != null ? (
              <Form.ErrorMessage id="phone-error">
                {fetcher.data.errors.fieldErrors.phone}
              </Form.ErrorMessage>
            ) : null}
          </Form.Field>

          <Form.Field>
            <Form.Label htmlFor={ActionFormData.keys.email}>
              Email <RequiredStar />
            </Form.Label>

            <Input
              ref={emailRef}
              id={ActionFormData.keys.email}
              type="email"
              name={ActionFormData.keys.email}
              defaultValue={defaultFosterFamily?.email}
              placeholder="jean@mail.com"
              hasError={fetcher.data?.errors?.fieldErrors.email != null}
              aria-describedby="email-error"
              leftAdornment={
                <Input.Adornment>
                  <Icon href="icon-envelope-solid" />
                </Input.Adornment>
              }
            />

            {fetcher.data?.errors?.fieldErrors.email != null ? (
              <Form.ErrorMessage id="email-error">
                {fetcher.data.errors.fieldErrors.email}
              </Form.ErrorMessage>
            ) : null}
          </Form.Field>

          <Form.Field>
            <Form.Label htmlFor={ActionFormData.keys.address}>
              Adresse <RequiredStar />
            </Form.Label>

            <Input
              ref={addressRef}
              id={ActionFormData.keys.address}
              type="text"
              name={ActionFormData.keys.address}
              defaultValue={defaultFosterFamily?.address}
              hasError={fetcher.data?.errors?.fieldErrors.address != null}
              aria-describedby="address-error"
              leftAdornment={
                <Input.Adornment>
                  <Icon href="icon-location-dot-solid" />
                </Input.Adornment>
              }
            />

            {fetcher.data?.errors?.fieldErrors.address != null ? (
              <Form.ErrorMessage id="address-error">
                {fetcher.data.errors.fieldErrors.address}
              </Form.ErrorMessage>
            ) : null}
          </Form.Field>

          <Form.Row>
            <Form.Field>
              <Form.Label htmlFor={ActionFormData.keys.zipCode}>
                Code postal <RequiredStar />
              </Form.Label>

              <Input
                ref={zipCodeRef}
                id={ActionFormData.keys.zipCode}
                type="text"
                inputMode="numeric"
                pattern="\d{5}"
                name={ActionFormData.keys.zipCode}
                defaultValue={defaultFosterFamily?.zipCode}
                hasError={fetcher.data?.errors?.fieldErrors.zipCode != null}
                aria-describedby="zipCode-error"
                leftAdornment={
                  <Input.Adornment>
                    <Icon href="icon-location-dot-solid" />
                  </Input.Adornment>
                }
              />

              {fetcher.data?.errors?.fieldErrors.zipCode != null ? (
                <Form.ErrorMessage id="zipCode-error">
                  {fetcher.data.errors.fieldErrors.zipCode}
                </Form.ErrorMessage>
              ) : null}
            </Form.Field>

            <Form.Field>
              <Form.Label htmlFor={ActionFormData.keys.city}>
                Ville <RequiredStar />
              </Form.Label>

              <Input
                ref={cityRef}
                id={ActionFormData.keys.city}
                type="text"
                name={ActionFormData.keys.city}
                defaultValue={defaultFosterFamily?.city}
                hasError={fetcher.data?.errors?.fieldErrors.city != null}
                aria-describedby="city-error"
                leftAdornment={
                  <Input.Adornment>
                    <Icon href="icon-location-dot-solid" />
                  </Input.Adornment>
                }
              />

              {fetcher.data?.errors?.fieldErrors.city != null ? (
                <Form.ErrorMessage id="city-error">
                  {fetcher.data.errors.fieldErrors.city}
                </Form.ErrorMessage>
              ) : null}
            </Form.Field>
          </Form.Row>

          <Separator />

          <HousingField defaultFosterFamily={defaultFosterFamily} />
          <GardenField defaultFosterFamily={defaultFosterFamily} />

          <Separator />

          <Form.Row>
            <Form.Field>
              <Form.Label>
                Disponibilité <RequiredStar />
              </Form.Label>

              <RadioInputList>
                {SORTED_AVAILABILITIES.map((availability) => (
                  <RadioInput
                    key={availability}
                    label={AVAILABILITY_TRANSLATION[availability]}
                    name={ActionFormData.keys.availability}
                    value={availability}
                    checked={availability === availabilityState}
                    onChange={() => setAvailabilityState(availability)}
                    disabled={defaultFosterFamily?.isBanned}
                  />
                ))}
              </RadioInputList>

              {defaultFosterFamily?.isBanned ? (
                <Form.HelperMessage>
                  La disponibilité d’une famille d’accueil bannie ne peut pas
                  être modifiée
                </Form.HelperMessage>
              ) : null}
            </Form.Field>

            {availabilityState !== FosterFamilyAvailability.UNKNOWN &&
            !defaultFosterFamily?.isBanned ? (
              <Form.Field>
                <Form.Label
                  htmlFor={ActionFormData.keys.availabilityExpirationDate}
                >
                  Jusqu’au
                </Form.Label>

                <Input
                  ref={availabilityDateRef}
                  id={ActionFormData.keys.availabilityExpirationDate}
                  type="date"
                  min={toIsoDateValue(DateTime.now().toJSDate())}
                  name={ActionFormData.keys.availabilityExpirationDate}
                  value={availabilityExpirationDateState}
                  onChange={(event) =>
                    setAvailabilityExpirationDateState(event.target.value)
                  }
                  hasError={
                    fetcher.data?.errors?.fieldErrors
                      .availabilityExpirationDate != null
                  }
                  aria-describedby={
                    fetcher.data?.errors?.fieldErrors
                      .availabilityExpirationDate != null
                      ? "availabilityExpirationDate-error"
                      : "availabilityExpirationDate-helper"
                  }
                  leftAdornment={
                    <Input.Adornment>
                      <Icon href="icon-calendar-days-solid" />
                    </Input.Adornment>
                  }
                  rightAdornment={
                    availabilityExpirationDateState !== "" ? (
                      <Input.ActionAdornment
                        onClick={() => setAvailabilityExpirationDateState("")}
                      >
                        <Icon href="icon-x-mark-solid" />
                      </Input.ActionAdornment>
                    ) : null
                  }
                />

                {fetcher.data?.errors?.fieldErrors.availabilityExpirationDate !=
                null ? (
                  <Form.ErrorMessage id="availabilityExpirationDate-error">
                    {fetcher.data.errors.fieldErrors.availabilityExpirationDate}
                  </Form.ErrorMessage>
                ) : null}

                <Form.HelperMessage id="availabilityExpirationDate-helper">
                  Une fois la date passée, la famille d’accueil sera{" "}
                  <strong className="text-caption-emphasis">
                    {
                      AVAILABILITY_TRANSLATION[
                        availabilityState === FosterFamilyAvailability.AVAILABLE
                          ? FosterFamilyAvailability.UNAVAILABLE
                          : FosterFamilyAvailability.AVAILABLE
                      ]
                    }
                  </strong>
                  .
                </Form.HelperMessage>
              </Form.Field>
            ) : null}
          </Form.Row>

          <Separator />

          <EmergenciesField defaultFosterFamily={defaultFosterFamily} />

          <Separator />

          <Form.Field>
            <Form.Label>
              Espèces à accueillir{" "}
              {isCreate || defaultFosterFamily.speciesToHost.length !== 0 ? (
                <RequiredStar />
              ) : null}
            </Form.Label>

            <CheckboxInputList>
              {SORTED_SPECIES.map((species, index) => (
                <CheckboxInput
                  ref={index === 0 ? speciesToHostRef : null}
                  key={species}
                  icon={<Icon href={SPECIES_ICON[species]} />}
                  label={SPECIES_TRANSLATION[species]}
                  name={ActionFormData.keys.speciesToHost}
                  value={species}
                  defaultChecked={defaultFosterFamily?.speciesToHost.includes(
                    species,
                  )}
                  aria-describedby="speciesToHost-error"
                />
              ))}
            </CheckboxInputList>

            {fetcher.data?.errors?.fieldErrors.speciesToHost != null ? (
              <Form.ErrorMessage id="speciesToHost-error">
                {fetcher.data.errors.fieldErrors.speciesToHost}
              </Form.ErrorMessage>
            ) : null}
          </Form.Field>

          <Form.Field>
            <Form.Label>Espèces déjà présentes</Form.Label>

            <CheckboxInputList>
              {SORTED_SPECIES.map((species) => (
                <CheckboxInput
                  key={species}
                  icon={<Icon href={SPECIES_ICON[species]} />}
                  label={SPECIES_TRANSLATION[species]}
                  name={ActionFormData.keys.speciesAlreadyPresent}
                  value={species}
                  defaultChecked={defaultFosterFamily?.speciesAlreadyPresent.includes(
                    species,
                  )}
                />
              ))}
            </CheckboxInputList>
          </Form.Field>

          <Separator />

          <Form.Row>
            <Form.Field>
              <Form.Label htmlFor={ActionFormData.keys.preVisitDate}>
                Pré-visite faite le
              </Form.Label>

              <Input
                ref={preVisitDateRef}
                id={ActionFormData.keys.preVisitDate}
                type="date"
                name={ActionFormData.keys.preVisitDate}
                value={preVisitDateState}
                onChange={(event) => setPreVisitDateState(event.target.value)}
                hasError={
                  fetcher.data?.errors?.fieldErrors.preVisitDate != null
                }
                aria-describedby="preVisitDate-error"
                leftAdornment={
                  <Input.Adornment>
                    <Icon href="icon-calendar-days-solid" />
                  </Input.Adornment>
                }
                rightAdornment={
                  preVisitDateState !== "" ? (
                    <Input.ActionAdornment
                      onClick={() => setPreVisitDateState("")}
                    >
                      <Icon href="icon-x-mark-solid" />
                    </Input.ActionAdornment>
                  ) : null
                }
              />

              {fetcher.data?.errors?.fieldErrors.preVisitDate != null ? (
                <Form.ErrorMessage id="preVisitDate-error">
                  {fetcher.data.errors.fieldErrors.preVisitDate}
                </Form.ErrorMessage>
              ) : null}
            </Form.Field>

            <Form.Field>
              <Form.Label>Par</Form.Label>

              <PreVisitAuthorInput
                externalNameKey={ActionFormData.keys.preVisitExternalName}
                userIdKey={ActionFormData.keys.preVisitUserId}
                defaultUser={defaultFosterFamily?.preVisitUser}
                defaultExternalName={defaultFosterFamily?.preVisitExternalName}
              />
            </Form.Field>
          </Form.Row>

          <Form.Field>
            <Form.Label>Type de pré-visite</Form.Label>

            <RadioInputList>
              {SORTED_PRE_VISIT_TYPES.map((type) => (
                <RadioInput
                  key={type}
                  label={PRE_VISIT_TYPE_TRANSLATION[type]}
                  name={ActionFormData.keys.preVisitType}
                  value={type}
                  defaultChecked={type === defaultFosterFamily?.preVisitType}
                />
              ))}
            </RadioInputList>
          </Form.Field>

          <Separator />

          <Form.Field>
            <Form.Label htmlFor={ActionFormData.keys.comments}>
              Commentaires privés
            </Form.Label>

            <Textarea
              ref={commentsRef}
              id={ActionFormData.keys.comments}
              name={ActionFormData.keys.comments}
              defaultValue={defaultFosterFamily?.comments ?? undefined}
              rows={5}
            />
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

function HousingField({
  defaultFosterFamily,
}: {
  defaultFosterFamily?: DefaultFosterFamily
}) {
  return (
    <Form.Field>
      <Form.Label>
        Type de logement <RequiredStar />
      </Form.Label>

      <RadioInputList>
        {SORTED_HOUSING.map((housing) => (
          <RadioInput
            key={housing}
            label={HOUSING_TRANSLATION[housing]}
            name={ActionFormData.keys.housing}
            value={housing}
            defaultChecked={
              housing ===
              (defaultFosterFamily?.housing ?? FosterFamilyHousing.UNKNOWN)
            }
          />
        ))}
      </RadioInputList>
    </Form.Field>
  )
}

function GardenField({
  defaultFosterFamily,
}: {
  defaultFosterFamily?: DefaultFosterFamily
}) {
  return (
    <Form.Field>
      <Form.Label>
        Présence d’un jardin <RequiredStar />
      </Form.Label>

      <RadioInputList>
        {SORTED_GARDEN.map((garden) => (
          <RadioInput
            key={garden}
            label={GARDEN_TRANSLATION[garden]}
            name={ActionFormData.keys.garden}
            value={garden}
            defaultChecked={
              garden ===
              (defaultFosterFamily?.garden ?? FosterFamilyGarden.UNKNOWN)
            }
          />
        ))}
      </RadioInputList>
    </Form.Field>
  )
}

function EmergenciesField({
  defaultFosterFamily,
}: {
  defaultFosterFamily?: DefaultFosterFamily
}) {
  return (
    <Form.Field>
      <Form.Label>
        Accepte les accueils court terme et d'urgence <RequiredStar />
      </Form.Label>

      <RadioInputList>
        <RadioInput
          label="Oui"
          name={ActionFormData.keys.emergencies}
          value={ActionFormData.schema.shape.emergencies.Enum.YES}
          defaultChecked={defaultFosterFamily?.emergencies === true}
        />

        <RadioInput
          label="Non"
          name={ActionFormData.keys.emergencies}
          value={ActionFormData.schema.shape.emergencies.Enum.NO}
          defaultChecked={defaultFosterFamily?.emergencies !== true}
        />
      </RadioInputList>
    </Form.Field>
  )
}
