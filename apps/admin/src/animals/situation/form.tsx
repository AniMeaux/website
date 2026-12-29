import { FormDataDelegate } from "@animeaux/form-data"
import type {
  AnimalDiet,
  AnimalDraft,
  FosterFamily,
  User,
} from "@animeaux/prisma"
import {
  AdoptionOption,
  AnimalDietPrescriber,
  Diagnosis,
  Gender,
  PickUpReason,
  ScreeningResult,
  Species,
  Status,
  UserGroup,
} from "@animeaux/prisma"
import { zu } from "@animeaux/zod-utils"
import type { SerializeFrom } from "@remix-run/node"
import type { FetcherWithComponents } from "@remix-run/react"
import { useLocation } from "@remix-run/react"
import { useEffect, useRef, useState } from "react"
import invariant from "tiny-invariant"

import {
  ADOPTION_OPTION_TRANSLATION,
  isAdoptionOptionUnknown,
  SORTED_ADOPTION_OPTION,
} from "#i/animals/adoption.js"
import {
  PICK_UP_REASON_TRANSLATION,
  SORTED_PICK_UP_REASON,
} from "#i/animals/pick-up.js"
import {
  SCREENING_RESULT_TRANSLATION,
  SORTED_SCREENING_RESULTS,
} from "#i/animals/screening.js"
import {
  DIAGNOSIS_TRANSLATION,
  SORTED_DIAGNOSIS,
} from "#i/animals/situation/diagnosis.js"
import {
  DIET_PRESCRIBER_TRANSLATION,
  SORTED_DIET_PRESCRIBER,
} from "#i/animals/situation/diet.js"
import {
  ACTIVE_ANIMAL_STATUS,
  SORTED_STATUS,
  STATUS_TRANSLATION,
} from "#i/animals/status.js"
import { Action } from "#i/core/actions.js"
import { toIsoDateValue } from "#i/core/dates.js"
import { Form } from "#i/core/form-elements/form.js"
import { Input } from "#i/core/form-elements/input.js"
import {
  RadioInput,
  RadioInputList,
} from "#i/core/form-elements/input-choice.js"
import { RequiredStar } from "#i/core/form-elements/required-star.js"
import { Select } from "#i/core/form-elements/select.js"
import { Textarea } from "#i/core/form-elements/textarea.js"
import { Separator } from "#i/core/layout/separator.js"
import { Icon } from "#i/generated/icon.js"
import { FosterFamilyInput } from "#i/routes/resources.foster-family/input.js"
import { ManagerInput } from "#i/routes/resources.manager/input.js"
import { PickUpLocationInput } from "#i/routes/resources.pick-up-location/input.js"
import { hasGroups } from "#i/users/groups.js"

const MAX_LENGTH_ERROR = "Veuillez entrer 255 caractères maximum"

export const ActionFormData = FormDataDelegate.create(
  zu.object({
    adoptionDate: zu.text(
      zu.coerce
        .date({ invalid_type_error: "Veuillez entrer une date valide" })
        .optional(),
    ),
    adoptionOption: zu.nativeEnum(AdoptionOption).optional(),
    comments: zu.string().trim(),
    diagnosis: zu.nativeEnum(Diagnosis).default(Diagnosis.UNKNOWN),
    dietEndDate: zu.text(
      zu.coerce
        .date({ invalid_type_error: "Veuillez entrer une date valide" })
        .optional(),
    ),
    dietFood: zu.string().trim().optional(),
    // The select has an empty value when nothing is chosen.
    dietPrescribedBy: zu
      .union([zu.nativeEnum(AnimalDietPrescriber), zu.literal("")])
      .optional(),
    dietQuantity: zu.string().trim().max(255, MAX_LENGTH_ERROR).optional(),
    dietReason: zu.string().trim().optional(),
    dietStartDate: zu.text(
      zu.coerce
        .date({ invalid_type_error: "Veuillez entrer une date valide" })
        .optional(),
    ),
    fosterFamilyId: zu.string().uuid().optional(),
    freeCity: zu.string().trim().optional(),
    freeComment: zu.string().trim().optional(),
    hasSpecificDiet: zu.enum(["YES", "NO"]).optional(),
    isSterilized: zu.enum(["YES", "NO", "NOT_MANDATORY"], {
      required_error: "Veuillez choisir une option",
    }),
    managerId: zu.string().uuid().optional(),
    nextVaccinationDate: zu.text(
      zu.coerce
        .date({ invalid_type_error: "Veuillez entrer une date valide" })
        .optional(),
    ),
    pickUpDate: zu.coerce.date({
      // An empty value is coerced to an invalid date, which is not covered by
      // `required_error` nor `invalid_type_error`.
      errorMap: () => ({ message: "Veuillez entrer une date valide" }),
    }),
    pickUpLocation: zu.string().trim().optional(),
    pickUpReason: zu.nativeEnum(PickUpReason, {
      required_error: "Veuillez choisir une raison",
    }),
    screeningFelv: zu
      .nativeEnum(ScreeningResult)
      .default(ScreeningResult.UNKNOWN),
    screeningFiv: zu
      .nativeEnum(ScreeningResult)
      .default(ScreeningResult.UNKNOWN),
    status: zu.nativeEnum(Status, {
      required_error: "Veuillez choisir un statut",
    }),
    vaccination: zu.enum(["MANDATORY", "WONT_BE_DONE"]),
  }),
)

type DietData = Pick<
  AnimalDiet,
  | "endDate"
  | "food"
  | "isSpecific"
  | "prescribedBy"
  | "quantity"
  | "reason"
  | "startDate"
>

/** Returns `null` when the question was not answered. */
export function getDietFromFormData(
  data: zu.infer<typeof ActionFormData.schema>,
): null | DietData {
  if (data.hasSpecificDiet == null) {
    return null
  }

  return {
    endDate: data.dietEndDate ?? null,
    food: data.dietFood || null,
    isSpecific:
      data.hasSpecificDiet ===
      ActionFormData.schema.shape.hasSpecificDiet.unwrap().Enum.YES,
    prescribedBy: data.dietPrescribedBy || null,
    quantity: data.dietQuantity || null,
    reason: data.dietReason || null,
    startDate: data.dietStartDate ?? null,
  }
}

type FormErrors = zu.inferFlattenedErrors<typeof ActionFormData.schema>

type DefaultAnimal = null | SerializeFrom<
  Pick<
    AnimalDraft,
    | "adoptionDate"
    | "adoptionOption"
    | "comments"
    | "diagnosis"
    | "freeCity"
    | "freeComment"
    | "gender"
    | "isSterilizationMandatory"
    | "isSterilized"
    | "isVaccinationMandatory"
    | "nextVaccinationDate"
    | "pickUpDate"
    | "pickUpLocation"
    | "pickUpReason"
    | "screeningFelv"
    | "screeningFiv"
    | "species"
    | "status"
  > & {
    diet?: null | DietData
    fosterFamily?: null | Pick<FosterFamily, "id" | "displayName">
    manager?: null | Pick<User, "id" | "displayName">
  }
>

export function AnimalSituationForm({
  isCreate = false,
  defaultAnimal,
  currentUser,
  fetcher,
  leaveAction,
}: {
  /** "Annuler" or "Retour", displayed on the left of the submit action. */
  leaveAction: React.ReactNode
  isCreate?: boolean
  defaultAnimal?: DefaultAnimal
  currentUser?: null | Pick<User, "id" | "displayName" | "groups">
  fetcher: FetcherWithComponents<{
    errors?: FormErrors
  }>
}) {
  const [statusState, setStatusState] = useState(
    defaultAnimal?.status ?? Status.UNAVAILABLE,
  )

  const [isVaccinationMandatoryState, setIsVaccinationMandatoryState] =
    useState(defaultAnimal?.isVaccinationMandatory !== false)

  // Only animals already adopted without a known option can keep it unknown.
  const canAdoptionOptionBeUnknown =
    !isCreate && defaultAnimal != null && isAdoptionOptionUnknown(defaultAnimal)

  const adoptionDateRef = useRef<HTMLInputElement>(null)
  const adoptionOptionRef = useRef<HTMLInputElement>(null)
  const commentsRef = useRef<HTMLTextAreaElement>(null)
  const dietEndDateRef = useRef<HTMLInputElement>(null)
  const dietFoodRef = useRef<HTMLInputElement>(null)
  const dietPrescribedByRef = useRef<HTMLSelectElement>(null)
  const dietQuantityRef = useRef<HTMLInputElement>(null)
  const dietStartDateRef = useRef<HTMLInputElement>(null)
  const isSterilizedRef = useRef<HTMLInputElement>(null)
  const managerRef = useRef<HTMLButtonElement>(null)
  const nextVaccinationDateRef = useRef<HTMLInputElement>(null)
  const pickUpDateRef = useRef<HTMLInputElement>(null)
  const pickUpLocationRef = useRef<HTMLButtonElement>(null)

  // Focus the first field having an error.
  useEffect(() => {
    if (fetcher.data?.errors != null) {
      if (fetcher.data.errors.formErrors.length > 0) {
        window.scrollTo({ top: 0 })
      } else if (fetcher.data.errors.fieldErrors.managerId != null) {
        managerRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.adoptionDate != null) {
        adoptionDateRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.adoptionOption != null) {
        adoptionOptionRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.pickUpDate != null) {
        pickUpDateRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.pickUpLocation != null) {
        pickUpLocationRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.isSterilized != null) {
        isSterilizedRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.nextVaccinationDate != null) {
        nextVaccinationDateRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.dietFood != null) {
        dietFoodRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.dietQuantity != null) {
        dietQuantityRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.dietPrescribedBy != null) {
        dietPrescribedByRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.dietStartDate != null) {
        dietStartDateRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.dietEndDate != null) {
        dietEndDateRef.current?.focus()
      }
    }
  }, [fetcher.data?.errors])

  const { hash } = useLocation()
  useEffect(() => {
    if (hash === `#${ActionFormData.keys.comments}`) {
      commentsRef.current?.focus()
    }
  }, [hash])

  return (
    <Form asChild hasHeader>
      <fetcher.Form method="POST" noValidate>
        <Form.Fields>
          <Form.Errors errors={fetcher.data?.errors?.formErrors} />

          <Form.Field>
            <Form.Label>
              Statut <RequiredStar />
            </Form.Label>

            <RadioInputList>
              {SORTED_STATUS.map((status) => (
                <RadioInput
                  key={status}
                  label={STATUS_TRANSLATION[status]}
                  name={ActionFormData.keys.status}
                  value={status}
                  checked={statusState === status}
                  onChange={() => setStatusState(status)}
                />
              ))}
            </RadioInputList>
          </Form.Field>

          {ACTIVE_ANIMAL_STATUS.includes(statusState) ? (
            <>
              <Separator />

              <Form.Field>
                <Form.Label>Famille d’accueil</Form.Label>

                <FosterFamilyInput
                  name={ActionFormData.keys.fosterFamilyId}
                  defaultValue={defaultAnimal?.fosterFamily}
                />
              </Form.Field>
            </>
          ) : null}

          {statusState === Status.FREE &&
          defaultAnimal?.species === Species.CAT ? (
            <>
              <Separator />

              <Form.Field>
                <Form.Label htmlFor={ActionFormData.keys.freeCity}>
                  Ville
                </Form.Label>

                <Input
                  id={ActionFormData.keys.freeCity}
                  name={ActionFormData.keys.freeCity}
                  defaultValue={defaultAnimal?.freeCity ?? undefined}
                  leftAdornment={
                    <Input.Adornment>
                      <Icon href="icon-location-dot-solid" />
                    </Input.Adornment>
                  }
                />
              </Form.Field>

              <Form.Field>
                <Form.Label htmlFor={ActionFormData.keys.freeComment}>
                  Informations complémentaires
                </Form.Label>

                <Textarea
                  id={ActionFormData.keys.freeComment}
                  name={ActionFormData.keys.freeComment}
                  defaultValue={defaultAnimal?.freeComment ?? undefined}
                  rows={2}
                />
              </Form.Field>
            </>
          ) : null}

          {statusState === Status.ADOPTED ? (
            <>
              <Separator />

              <Form.Field>
                <Form.Label htmlFor={ActionFormData.keys.adoptionDate}>
                  Date d’adoption <RequiredStar />
                </Form.Label>

                <Input
                  ref={adoptionDateRef}
                  id={ActionFormData.keys.adoptionDate}
                  type="date"
                  name={ActionFormData.keys.adoptionDate}
                  defaultValue={toIsoDateValue(defaultAnimal?.adoptionDate)}
                  hasError={
                    fetcher.data?.errors?.fieldErrors.adoptionDate != null
                  }
                  aria-describedby="adoptionDate-error"
                  leftAdornment={
                    <Input.Adornment>
                      <Icon href="icon-calendar-days-solid" />
                    </Input.Adornment>
                  }
                />

                {fetcher.data?.errors?.fieldErrors.adoptionDate != null ? (
                  <Form.ErrorMessage id="adoptionDate-error">
                    {fetcher.data.errors.fieldErrors.adoptionDate}
                  </Form.ErrorMessage>
                ) : null}
              </Form.Field>

              <Form.Field>
                <Form.Label>
                  Option d’adoption <RequiredStar />
                </Form.Label>

                <RadioInputList>
                  {SORTED_ADOPTION_OPTION.filter(
                    (adoptionOption) =>
                      adoptionOption !== AdoptionOption.UNKNOWN ||
                      canAdoptionOptionBeUnknown,
                  ).map((adoptionOption, index) => (
                    <RadioInput
                      ref={index === 0 ? adoptionOptionRef : undefined}
                      key={adoptionOption}
                      label={ADOPTION_OPTION_TRANSLATION[adoptionOption]}
                      name={ActionFormData.keys.adoptionOption}
                      value={adoptionOption}
                      defaultChecked={
                        adoptionOption ===
                        (defaultAnimal?.adoptionOption ??
                          AdoptionOption.UNKNOWN)
                      }
                      aria-describedby="adoptionOption-error"
                    />
                  ))}
                </RadioInputList>

                {fetcher.data?.errors?.fieldErrors.adoptionOption != null ? (
                  <Form.ErrorMessage id="adoptionOption-error">
                    {fetcher.data.errors.fieldErrors.adoptionOption}
                  </Form.ErrorMessage>
                ) : null}
              </Form.Field>
            </>
          ) : null}

          <Separator />

          <Form.Field>
            <Form.Label>
              Responsable{" "}
              {isCreate || defaultAnimal?.manager != null ? (
                <RequiredStar />
              ) : null}
            </Form.Label>

            <ManagerInput
              ref={managerRef}
              name={ActionFormData.keys.managerId}
              defaultValue={
                defaultAnimal?.manager ??
                (isCreate &&
                currentUser != null &&
                hasGroups(currentUser, [UserGroup.ANIMAL_MANAGER])
                  ? currentUser
                  : null)
              }
              hasError={fetcher.data?.errors?.fieldErrors.managerId != null}
              aria-describedby="managerId-error"
            />

            {fetcher.data?.errors?.fieldErrors.managerId != null ? (
              <Form.ErrorMessage id="managerId-error">
                {fetcher.data.errors.fieldErrors.managerId}
              </Form.ErrorMessage>
            ) : null}
          </Form.Field>

          <Separator />

          <Form.Row>
            <Form.Field>
              <Form.Label htmlFor={ActionFormData.keys.pickUpDate}>
                Date de prise en charge <RequiredStar />
              </Form.Label>

              <Input
                ref={pickUpDateRef}
                id={ActionFormData.keys.pickUpDate}
                type="date"
                name={ActionFormData.keys.pickUpDate}
                defaultValue={toIsoDateValue(defaultAnimal?.pickUpDate)}
                hasError={fetcher.data?.errors?.fieldErrors.pickUpDate != null}
                aria-describedby="pickUpDate-error"
                leftAdornment={
                  <Input.Adornment>
                    <Icon href="icon-calendar-days-solid" />
                  </Input.Adornment>
                }
              />

              {fetcher.data?.errors?.fieldErrors.pickUpDate != null ? (
                <Form.ErrorMessage id="pickUpDate-error">
                  {fetcher.data.errors.fieldErrors.pickUpDate}
                </Form.ErrorMessage>
              ) : null}
            </Form.Field>

            <Form.Field>
              <Form.Label>
                Lieux de prise en charge{" "}
                {isCreate || defaultAnimal?.pickUpLocation != null ? (
                  <RequiredStar />
                ) : null}
              </Form.Label>

              <PickUpLocationInput
                ref={pickUpLocationRef}
                name={ActionFormData.keys.pickUpLocation}
                defaultValue={defaultAnimal?.pickUpLocation}
                hasError={
                  fetcher.data?.errors?.fieldErrors.pickUpLocation != null
                }
                aria-describedby="pickUpLocation-error"
              />

              {fetcher.data?.errors?.fieldErrors.pickUpLocation != null ? (
                <Form.ErrorMessage id="pickUpLocation-error">
                  {fetcher.data.errors.fieldErrors.pickUpLocation}
                </Form.ErrorMessage>
              ) : null}
            </Form.Field>
          </Form.Row>

          <Form.Field>
            <Form.Label>
              Raison de la prise en charge <RequiredStar />
            </Form.Label>

            <RadioInputList>
              {SORTED_PICK_UP_REASON.map((pickUpReason) => (
                <RadioInput
                  key={pickUpReason}
                  label={PICK_UP_REASON_TRANSLATION[pickUpReason]}
                  name={ActionFormData.keys.pickUpReason}
                  value={pickUpReason}
                  defaultChecked={
                    pickUpReason ===
                    (defaultAnimal?.pickUpReason ?? PickUpReason.OTHER)
                  }
                />
              ))}
            </RadioInputList>
          </Form.Field>

          <Separator />

          <Form.Field>
            <Form.Label>
              Stérilisé <RequiredStar />
            </Form.Label>

            <RadioInputList>
              <RadioInput
                ref={isSterilizedRef}
                label="Oui"
                name={ActionFormData.keys.isSterilized}
                value={ActionFormData.schema.shape.isSterilized.Enum.YES}
                defaultChecked={defaultAnimal?.isSterilized === true}
                aria-describedby="isSterilized-error"
              />

              <RadioInput
                label="Non"
                name={ActionFormData.keys.isSterilized}
                value={ActionFormData.schema.shape.isSterilized.Enum.NO}
                defaultChecked={
                  !defaultAnimal?.isSterilized &&
                  defaultAnimal?.isSterilizationMandatory !== false
                }
                aria-describedby="isSterilized-error"
              />

              <RadioInput
                label="Non, et ne le sera pas"
                name={ActionFormData.keys.isSterilized}
                value={
                  ActionFormData.schema.shape.isSterilized.Enum.NOT_MANDATORY
                }
                defaultChecked={
                  defaultAnimal?.isSterilizationMandatory === false
                }
                aria-describedby="isSterilized-error"
              />
            </RadioInputList>

            {fetcher.data?.errors?.fieldErrors.isSterilized != null ? (
              <Form.ErrorMessage id="isSterilized-error">
                {fetcher.data.errors.fieldErrors.isSterilized}
              </Form.ErrorMessage>
            ) : null}
          </Form.Field>

          <Form.Row>
            <Form.Field>
              <Form.Label>
                Vaccination <RequiredStar />
              </Form.Label>

              <RadioInputList>
                <RadioInput
                  label="Obligatoire"
                  name={ActionFormData.keys.vaccination}
                  value={ActionFormData.schema.shape.vaccination.Enum.MANDATORY}
                  checked={isVaccinationMandatoryState}
                  onChange={() => setIsVaccinationMandatoryState(true)}
                />

                <RadioInput
                  label="Ne sera pas faite"
                  name={ActionFormData.keys.vaccination}
                  value={
                    ActionFormData.schema.shape.vaccination.Enum.WONT_BE_DONE
                  }
                  checked={!isVaccinationMandatoryState}
                  onChange={() => setIsVaccinationMandatoryState(false)}
                />
              </RadioInputList>
            </Form.Field>

            {isVaccinationMandatoryState ? (
              <Form.Field>
                <Form.Label htmlFor={ActionFormData.keys.nextVaccinationDate}>
                  Prochaine vaccination{" "}
                  {!isCreate && defaultAnimal?.nextVaccinationDate != null ? (
                    <RequiredStar />
                  ) : null}
                </Form.Label>

                <Input
                  ref={nextVaccinationDateRef}
                  id={ActionFormData.keys.nextVaccinationDate}
                  type="date"
                  min={toIsoDateValue(new Date())}
                  name={ActionFormData.keys.nextVaccinationDate}
                  defaultValue={toIsoDateValue(
                    defaultAnimal?.nextVaccinationDate,
                  )}
                  hasError={
                    fetcher.data?.errors?.fieldErrors.nextVaccinationDate !=
                    null
                  }
                  aria-describedby="nextVaccinationDate-error"
                  leftAdornment={
                    <Input.Adornment>
                      <Icon href="icon-calendar-days-solid" />
                    </Input.Adornment>
                  }
                />

                {fetcher.data?.errors?.fieldErrors.nextVaccinationDate !=
                null ? (
                  <Form.ErrorMessage id="nextVaccinationDate-error">
                    {fetcher.data.errors.fieldErrors.nextVaccinationDate}
                  </Form.ErrorMessage>
                ) : null}
              </Form.Field>
            ) : null}
          </Form.Row>

          {defaultAnimal?.species === Species.CAT ? (
            <Form.Row>
              <Form.Field>
                <Form.Label>
                  Dépistage FIV <RequiredStar />
                </Form.Label>

                <RadioInputList>
                  {SORTED_SCREENING_RESULTS.map((result) => (
                    <RadioInput
                      key={result}
                      label={SCREENING_RESULT_TRANSLATION[result][Gender.MALE]}
                      name={ActionFormData.keys.screeningFiv}
                      value={result}
                      defaultChecked={
                        result ===
                        (defaultAnimal?.screeningFiv ?? ScreeningResult.UNKNOWN)
                      }
                    />
                  ))}
                </RadioInputList>
              </Form.Field>

              <Form.Field>
                <Form.Label>
                  Dépistage FeLV <RequiredStar />
                </Form.Label>

                <RadioInputList>
                  {SORTED_SCREENING_RESULTS.map((result) => (
                    <RadioInput
                      key={result}
                      label={SCREENING_RESULT_TRANSLATION[result][Gender.MALE]}
                      name={ActionFormData.keys.screeningFelv}
                      value={result}
                      defaultChecked={
                        result ===
                        (defaultAnimal?.screeningFelv ??
                          ScreeningResult.UNKNOWN)
                      }
                    />
                  ))}
                </RadioInputList>
              </Form.Field>
            </Form.Row>
          ) : null}

          <DiagnosisField defaultAnimal={defaultAnimal} />

          <Separator />

          <DietFields
            defaultDiet={defaultAnimal?.diet}
            errors={fetcher.data?.errors}
            endDateRef={dietEndDateRef}
            foodRef={dietFoodRef}
            prescribedByRef={dietPrescribedByRef}
            quantityRef={dietQuantityRef}
            startDateRef={dietStartDateRef}
          />

          <Separator />

          <Form.Field>
            <Form.Label htmlFor={ActionFormData.keys.comments}>
              Commentaires privés
            </Form.Label>

            <Textarea
              ref={commentsRef}
              id={ActionFormData.keys.comments}
              name={ActionFormData.keys.comments}
              defaultValue={defaultAnimal?.comments ?? undefined}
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

function DiagnosisField({ defaultAnimal }: { defaultAnimal?: DefaultAnimal }) {
  const gender = defaultAnimal?.gender
  invariant(gender != null, "gender must be defined")

  if (defaultAnimal?.species !== Species.DOG) {
    return null
  }

  return (
    <Form.Field>
      <Form.Label>
        Diagnose <RequiredStar />
      </Form.Label>

      <RadioInputList>
        {SORTED_DIAGNOSIS.map((diagnosis) => (
          <RadioInput
            key={diagnosis}
            label={DIAGNOSIS_TRANSLATION[diagnosis][gender]}
            name={ActionFormData.keys.diagnosis}
            value={diagnosis}
            defaultChecked={
              diagnosis === (defaultAnimal?.diagnosis ?? Diagnosis.UNKNOWN)
            }
          />
        ))}
      </RadioInputList>
    </Form.Field>
  )
}

function DietFields({
  defaultDiet,
  errors,
  endDateRef,
  foodRef,
  prescribedByRef,
  quantityRef,
  startDateRef,
}: {
  defaultDiet?: null | SerializeFrom<DietData>
  errors?: FormErrors
  endDateRef: React.RefObject<HTMLInputElement>
  foodRef: React.RefObject<HTMLInputElement>
  prescribedByRef: React.RefObject<HTMLSelectElement>
  quantityRef: React.RefObject<HTMLInputElement>
  startDateRef: React.RefObject<HTMLInputElement>
}) {
  // Stays undefined until the question is answered.
  const [isSpecificState, setIsSpecificState] = useState(
    defaultDiet?.isSpecific,
  )
  const answers = ActionFormData.schema.shape.hasSpecificDiet.unwrap().Enum

  return (
    <>
      <Form.Field>
        <Form.Label>Alimentation spécifique</Form.Label>

        <RadioInputList>
          <RadioInput
            label="Oui"
            name={ActionFormData.keys.hasSpecificDiet}
            value={answers.YES}
            checked={isSpecificState === true}
            onChange={() => setIsSpecificState(true)}
          />

          <RadioInput
            label="Non"
            name={ActionFormData.keys.hasSpecificDiet}
            value={answers.NO}
            checked={isSpecificState === false}
            onChange={() => setIsSpecificState(false)}
          />
        </RadioInputList>
      </Form.Field>

      {isSpecificState ? (
        <>
          <Form.Field>
            <Form.Label htmlFor={ActionFormData.keys.dietFood}>
              Quoi <RequiredStar />
            </Form.Label>
            <Input
              ref={foodRef}
              id={ActionFormData.keys.dietFood}
              name={ActionFormData.keys.dietFood}
              defaultValue={defaultDiet?.food ?? undefined}
              hasError={errors?.fieldErrors.dietFood != null}
              aria-describedby="dietFood-error"
            />
            {errors?.fieldErrors.dietFood != null ? (
              <Form.ErrorMessage id="dietFood-error">
                {errors.fieldErrors.dietFood}
              </Form.ErrorMessage>
            ) : null}
          </Form.Field>

          <Form.Row>
            <Form.Field>
              <Form.Label htmlFor={ActionFormData.keys.dietQuantity}>
                Quantité
              </Form.Label>
              <Input
                ref={quantityRef}
                id={ActionFormData.keys.dietQuantity}
                name={ActionFormData.keys.dietQuantity}
                defaultValue={defaultDiet?.quantity ?? undefined}
                hasError={errors?.fieldErrors.dietQuantity != null}
                aria-describedby="dietQuantity-error"
              />
              {errors?.fieldErrors.dietQuantity != null ? (
                <Form.ErrorMessage id="dietQuantity-error">
                  {errors.fieldErrors.dietQuantity}
                </Form.ErrorMessage>
              ) : null}
            </Form.Field>

            <Form.Field>
              <Form.Label htmlFor={ActionFormData.keys.dietPrescribedBy}>
                Prescrite par
              </Form.Label>
              <Select
                ref={prescribedByRef}
                id={ActionFormData.keys.dietPrescribedBy}
                name={ActionFormData.keys.dietPrescribedBy}
                defaultValue={defaultDiet?.prescribedBy ?? undefined}
                hasError={errors?.fieldErrors.dietPrescribedBy != null}
                aria-describedby="dietPrescribedBy-error"
              >
                <option value="">Non précisé</option>

                {SORTED_DIET_PRESCRIBER.map((prescriber) => (
                  <option key={prescriber} value={prescriber}>
                    {DIET_PRESCRIBER_TRANSLATION[prescriber]}
                  </option>
                ))}
              </Select>
              {errors?.fieldErrors.dietPrescribedBy != null ? (
                <Form.ErrorMessage id="dietPrescribedBy-error">
                  {errors.fieldErrors.dietPrescribedBy}
                </Form.ErrorMessage>
              ) : null}
            </Form.Field>
          </Form.Row>

          <Form.Row>
            <Form.Field>
              <Form.Label htmlFor={ActionFormData.keys.dietStartDate}>
                Depuis
              </Form.Label>
              <Input
                ref={startDateRef}
                id={ActionFormData.keys.dietStartDate}
                type="date"
                leftAdornment={
                  <Input.Adornment>
                    <Icon href="icon-calendar-days-solid" />
                  </Input.Adornment>
                }
                name={ActionFormData.keys.dietStartDate}
                defaultValue={toIsoDateValue(defaultDiet?.startDate)}
                hasError={errors?.fieldErrors.dietStartDate != null}
                aria-describedby="dietStartDate-error"
              />
              {errors?.fieldErrors.dietStartDate != null ? (
                <Form.ErrorMessage id="dietStartDate-error">
                  {errors.fieldErrors.dietStartDate}
                </Form.ErrorMessage>
              ) : null}
            </Form.Field>

            <Form.Field>
              <Form.Label htmlFor={ActionFormData.keys.dietEndDate}>
                Jusqu’au
              </Form.Label>
              <Input
                ref={endDateRef}
                id={ActionFormData.keys.dietEndDate}
                type="date"
                leftAdornment={
                  <Input.Adornment>
                    <Icon href="icon-calendar-days-solid" />
                  </Input.Adornment>
                }
                name={ActionFormData.keys.dietEndDate}
                defaultValue={toIsoDateValue(defaultDiet?.endDate)}
                hasError={errors?.fieldErrors.dietEndDate != null}
                aria-describedby="dietEndDate-error"
              />
              {errors?.fieldErrors.dietEndDate != null ? (
                <Form.ErrorMessage id="dietEndDate-error">
                  {errors.fieldErrors.dietEndDate}
                </Form.ErrorMessage>
              ) : null}
            </Form.Field>
          </Form.Row>

          <Form.Field>
            <Form.Label htmlFor={ActionFormData.keys.dietReason}>
              Pourquoi
            </Form.Label>

            <Textarea
              id={ActionFormData.keys.dietReason}
              name={ActionFormData.keys.dietReason}
              defaultValue={defaultDiet?.reason ?? undefined}
              rows={2}
            />
          </Form.Field>
        </>
      ) : null}
    </>
  )
}
