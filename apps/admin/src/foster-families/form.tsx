import type { FosterFamily, User } from "@animeaux/prisma"
import {
  FosterFamilyAvailability,
  FosterFamilyGarden,
  FosterFamilyHousing,
  FosterFamilyType,
} from "@animeaux/prisma"
import type { zu } from "@animeaux/zod-utils"
import type { SerializeFrom } from "@remix-run/node"
import type { FetcherWithComponents } from "@remix-run/react"
import { useLocation } from "@remix-run/react"
import { DateTime } from "luxon"
import { useEffect, useRef, useState } from "react"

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
  AGE_TO_HOST_ICON,
  AGE_TO_HOST_TRANSLATION,
  CARE_TO_PROVIDE_ICON,
  CARE_TO_PROVIDE_TRANSLATION,
  DURATION_TO_HOST_ICON,
  DURATION_TO_HOST_TRANSLATION,
  SORTED_AGES_TO_HOST,
  SORTED_CARE_TO_PROVIDE,
  SORTED_DURATIONS_TO_HOST,
  SORTED_TEMPERAMENTS_TO_HOST,
  TEMPERAMENT_TO_HOST_ICON,
  TEMPERAMENT_TO_HOST_TRANSLATION,
} from "#i/foster-families/acceptance.js"
import type { ActionFormDataForUpdate } from "#i/foster-families/action-form-data.js"
import { ActionFormData } from "#i/foster-families/action-form-data.js"
import {
  AVAILABILITY_TRANSLATION,
  AvailabilityIcon,
  SORTED_AVAILABILITIES,
} from "#i/foster-families/availability.js"
import { ChildrenField } from "#i/foster-families/children-field.js"
import type { DefaultFamilyAnimal } from "#i/foster-families/family-animals-field.js"
import { FamilyAnimalsField } from "#i/foster-families/family-animals-field.js"
import {
  AnswerField,
  FormSectionTitle,
  InlineChoicesField,
  MultipleChoicesField,
} from "#i/foster-families/form-fields.js"
import {
  GARDEN_TRANSLATION,
  HOUSING_TRANSLATION,
  ICON_BY_HOUSING,
  SORTED_GARDEN,
  SORTED_HOUSING,
} from "#i/foster-families/housing.js"
import {
  PRE_VISIT_TYPE_ICON,
  PRE_VISIT_TYPE_TRANSLATION,
  SORTED_PRE_VISIT_TYPES,
} from "#i/foster-families/pre-visit.js"
import {
  SORTED_TYPES,
  TYPE_ICON,
  TYPE_TRANSLATION,
} from "#i/foster-families/type.js"
import { Icon } from "#i/generated/icon.js"
import { PreVisitAuthorInput } from "#i/routes/resources.pre-visit-author/input.js"

type DefaultFosterFamily = null | SerializeFrom<
  Pick<
    FosterFamily,
    | "address"
    | "agesToHost"
    | "careToProvide"
    | "durationsToHost"
    | "gendersToHost"
    | "hasBalcony"
    | "hasFamilyAnimals"
    | "hasSecuredWindows"
    | "hasSupplyAccess"
    | "hasVehicle"
    | "hasVetAccess"
    | "hasChildren"
    | "surface"
    | "temperamentsToHost"
    | "type"
    | "childrenBirthYears"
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
    familyAnimals: DefaultFamilyAnimal[]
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
  const familyAnimalsRef = useRef<HTMLDivElement>(null)
  const childrenRef = useRef<HTMLDivElement>(null)
  const phoneRef = useRef<HTMLInputElement>(null)
  const preVisitDateRef = useRef<HTMLInputElement>(null)
  const speciesToHostRef = useRef<HTMLInputElement>(null)
  const surfaceRef = useRef<HTMLInputElement>(null)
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
      } else if (fetcher.data.errors.fieldErrors.surface != null) {
        surfaceRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.childrenBirthYears != null) {
        childrenRef.current?.scrollIntoView()
      } else if (
        fetcher.data.errors.fieldErrors.familyAnimals != null ||
        fetcher.data.errors.fieldErrors.speciesAlreadyPresent != null
      ) {
        familyAnimalsRef.current?.scrollIntoView()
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

          <FormSectionTitle>Son foyer</FormSectionTitle>

          <TypeField defaultFosterFamily={defaultFosterFamily} />
          <HousingField defaultFosterFamily={defaultFosterFamily} />

          <Form.Field>
            <Form.Label htmlFor={ActionFormData.keys.surface}>
              Surface (en m²)
            </Form.Label>

            <Input
              ref={surfaceRef}
              id={ActionFormData.keys.surface}
              type="text"
              inputMode="numeric"
              name={ActionFormData.keys.surface}
              defaultValue={defaultFosterFamily?.surface ?? undefined}
              hasError={fetcher.data?.errors?.fieldErrors.surface != null}
              aria-describedby="surface-error"
              leftAdornment={
                <Input.Adornment>
                  <Icon href="icon-expand-solid" />
                </Input.Adornment>
              }
            />

            {fetcher.data?.errors?.fieldErrors.surface != null ? (
              <Form.ErrorMessage id="surface-error">
                {fetcher.data.errors.fieldErrors.surface}
              </Form.ErrorMessage>
            ) : null}
          </Form.Field>

          <GardenField defaultFosterFamily={defaultFosterFamily} />

          <AnswerField
            icon="icon-fence-solid"
            label="Présence d’un balcon"
            name={ActionFormData.keys.hasBalcony}
            defaultValue={defaultFosterFamily?.hasBalcony}
          />

          <AnswerField
            icon="icon-window-solid"
            label="Fenêtres sécurisées"
            name={ActionFormData.keys.hasSecuredWindows}
            defaultValue={defaultFosterFamily?.hasSecuredWindows}
          />

          <AnswerField
            icon="icon-car-solid"
            label="Véhiculée"
            name={ActionFormData.keys.hasVehicle}
            defaultValue={defaultFosterFamily?.hasVehicle}
          />

          <AnswerField
            icon="icon-stethoscope-solid"
            label="Accès à nos vétérinaires"
            name={ActionFormData.keys.hasVetAccess}
            defaultValue={defaultFosterFamily?.hasVetAccess}
          />

          <AnswerField
            icon="icon-bowl-food-solid"
            label="Accès au ravitaillement"
            name={ActionFormData.keys.hasSupplyAccess}
            defaultValue={defaultFosterFamily?.hasSupplyAccess}
          />

          <div ref={childrenRef} className="flex scroll-mt-20 flex-col gap-5">
            <ChildrenField
              defaultAnswer={defaultFosterFamily?.hasChildren}
              defaultBirthYears={defaultFosterFamily?.childrenBirthYears}
              errors={fetcher.data?.errors?.fieldErrors.childrenBirthYears}
            />
          </div>

          <div
            ref={familyAnimalsRef}
            className="flex scroll-mt-20 flex-col gap-5"
          >
            <FamilyAnimalsField
              defaultAnimals={defaultFosterFamily?.familyAnimals}
              defaultAnswer={defaultFosterFamily?.hasFamilyAnimals}
              defaultSpeciesAlreadyPresent={
                defaultFosterFamily?.speciesAlreadyPresent
              }
              errors={fetcher.data?.errors?.fieldErrors.familyAnimals}
              speciesErrors={
                fetcher.data?.errors?.fieldErrors.speciesAlreadyPresent
              }
            />
          </div>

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
                    icon={<AvailabilityIcon availability={availability} />}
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

          <FormSectionTitle>Ce qu’elle accepte</FormSectionTitle>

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

          <MultipleChoicesField
            label="Âges acceptés"
            getIcon={(age) => AGE_TO_HOST_ICON[age]}
            name={ActionFormData.keys.agesToHost}
            values={SORTED_AGES_TO_HOST}
            translation={AGE_TO_HOST_TRANSLATION}
            defaultValues={defaultFosterFamily?.agesToHost}
          />

          <MultipleChoicesField
            label="Genres acceptés"
            getIcon={(gender) => GENDER_ICON[gender].solid}
            name={ActionFormData.keys.gendersToHost}
            values={SORTED_GENDERS}
            translation={GENDER_TRANSLATION}
            defaultValues={defaultFosterFamily?.gendersToHost}
          />

          <MultipleChoicesField
            label="Caractères acceptés"
            getIcon={(temperament) => TEMPERAMENT_TO_HOST_ICON[temperament]}
            className="[--choice-min-width:10rem]"
            name={ActionFormData.keys.temperamentsToHost}
            values={SORTED_TEMPERAMENTS_TO_HOST}
            translation={TEMPERAMENT_TO_HOST_TRANSLATION}
            defaultValues={defaultFosterFamily?.temperamentsToHost}
          />

          <MultipleChoicesField
            label="Soins possibles"
            getIcon={(care) => CARE_TO_PROVIDE_ICON[care]}
            className="[--choice-min-width:10rem]"
            name={ActionFormData.keys.careToProvide}
            values={SORTED_CARE_TO_PROVIDE}
            translation={CARE_TO_PROVIDE_TRANSLATION}
            defaultValues={defaultFosterFamily?.careToProvide}
          />

          <MultipleChoicesField
            label="Durée d’accueil"
            getIcon={(duration) => DURATION_TO_HOST_ICON[duration]}
            name={ActionFormData.keys.durationsToHost}
            values={SORTED_DURATIONS_TO_HOST}
            translation={DURATION_TO_HOST_TRANSLATION}
            defaultValues={defaultFosterFamily?.durationsToHost}
          />

          <EmergenciesField defaultFosterFamily={defaultFosterFamily} />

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
                  icon={<Icon href={PRE_VISIT_TYPE_ICON[type]} />}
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

function TypeField({
  defaultFosterFamily,
}: {
  defaultFosterFamily?: DefaultFosterFamily
}) {
  // New foster families are most often individuals.
  const defaultType = defaultFosterFamily?.type ?? FosterFamilyType.INDIVIDUAL

  return (
    <Form.Field>
      <Form.Label>
        Type de famille d’accueil <RequiredStar />
      </Form.Label>

      <RadioInputList>
        {SORTED_TYPES.map((type) => (
          <RadioInput
            key={type}
            icon={<Icon href={TYPE_ICON[type]} />}
            label={TYPE_TRANSLATION[type]}
            name={ActionFormData.keys.type}
            value={type}
            defaultChecked={type === defaultType}
          />
        ))}
      </RadioInputList>
    </Form.Field>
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
            icon={ICON_BY_HOUSING[housing]}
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
    <InlineChoicesField icon="icon-tree-solid" label="Présence d’un jardin">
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
    </InlineChoicesField>
  )
}

function EmergenciesField({
  defaultFosterFamily,
}: {
  defaultFosterFamily?: DefaultFosterFamily
}) {
  return (
    <InlineChoicesField
      icon="icon-siren-on-solid"
      label="Accepte les accueils court terme et d’urgence"
    >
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
    </InlineChoicesField>
  )
}
