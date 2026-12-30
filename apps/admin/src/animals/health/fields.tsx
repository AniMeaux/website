import { FormDataDelegate } from "@animeaux/form-data"
import type { Animal, AnimalDiet, AnimalDraft } from "@animeaux/prisma"
import {
  AnimalDietPrescriber,
  Diagnosis,
  Gender,
  ScreeningResult,
  Species,
} from "@animeaux/prisma"
import { zu } from "@animeaux/zod-utils"
import type { SerializeFrom } from "@remix-run/node"
import { useEffect, useRef, useState } from "react"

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
import { toIsoDateValue } from "#i/core/dates.js"
import { Form } from "#i/core/form-elements/form.js"
import { Input } from "#i/core/form-elements/input.js"
import {
  CheckboxInput,
  RadioInput,
  RadioInputList,
} from "#i/core/form-elements/input-choice.js"
import { RequiredStar } from "#i/core/form-elements/required-star.js"
import { Select } from "#i/core/form-elements/select.js"
import { Textarea } from "#i/core/form-elements/textarea.js"
import { Separator } from "#i/core/layout/separator.js"
import { Icon } from "#i/generated/icon.js"

const MAX_LENGTH_ERROR = "Veuillez entrer 255 caractères maximum"

const OptionalDateSchema = zu.text(
  zu.coerce
    .date({ invalid_type_error: "Veuillez entrer une date valide" })
    .optional(),
)

const OptionalTextSchema = zu
  .string()
  .trim()
  .max(255, MAX_LENGTH_ERROR)
  .optional()

/** What is asked when creating an animal. */
export const HEALTH_SHAPE = {
  diagnosis: zu.nativeEnum(Diagnosis).default(Diagnosis.UNKNOWN),
  dietEndDate: OptionalDateSchema,
  dietFood: zu.string().trim().optional(),
  // The select has an empty value when nothing is chosen.
  dietPrescribedBy: zu
    .union([zu.nativeEnum(AnimalDietPrescriber), zu.literal("")])
    .optional(),
  dietQuantity: OptionalTextSchema,
  dietReason: zu.string().trim().optional(),
  dietStartDate: OptionalDateSchema,
  hasSpecificDiet: zu.enum(["YES", "NO"]).optional(),
  isSterilizationDateUnknown: zu.checkbox(),
  isSterilized: zu.enum(["YES", "NO", "NOT_MANDATORY"], {
    required_error: "Veuillez choisir une option",
  }),
  nextVaccinationDate: OptionalDateSchema,
  screeningFelv: zu
    .nativeEnum(ScreeningResult)
    .default(ScreeningResult.UNKNOWN),
  screeningFiv: zu.nativeEnum(ScreeningResult).default(ScreeningResult.UNKNOWN),
  sterilizationDate: OptionalDateSchema,
  vaccination: zu.enum(["MANDATORY", "WONT_BE_DONE"]),
}

export const ActionFormData = FormDataDelegate.create(
  zu.object({
    ...HEALTH_SHAPE,
    diagnosisDate: OptionalDateSchema,
    diagnosisVeterinarian: OptionalTextSchema,
    lastDewormingDate: OptionalDateSchema,
    lastDewormingProduct: OptionalTextSchema,
    lastFleaTreatmentDate: OptionalDateSchema,
    lastFleaTreatmentProduct: OptionalTextSchema,
    lastVaccinationDate: OptionalDateSchema,
    screeningFelvDate: OptionalDateSchema,
    screeningFivDate: OptionalDateSchema,
  }),
)

type HealthData = zu.infer<typeof ActionFormData.schema>
type DraftHealthData = Pick<HealthData, keyof typeof HEALTH_SHAPE>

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
function getDietFromFormData(data: DraftHealthData): null | DietData {
  if (data.hasSpecificDiet == null) {
    return null
  }

  return {
    endDate: data.dietEndDate ?? null,
    food: data.dietFood || null,
    isSpecific:
      data.hasSpecificDiet === HEALTH_SHAPE.hasSpecificDiet.unwrap().Enum.YES,
    prescribedBy: data.dietPrescribedBy || null,
    quantity: data.dietQuantity || null,
    reason: data.dietReason || null,
    startDate: data.dietStartDate ?? null,
  }
}

export function getHealthFromFormData(data: DraftHealthData) {
  return {
    diagnosis: data.diagnosis,
    diet: getDietFromFormData(data),
    isSterilizationDateUnknown: data.isSterilizationDateUnknown,
    isSterilizationMandatory:
      data.isSterilized !== HEALTH_SHAPE.isSterilized.Enum.NOT_MANDATORY,
    isSterilized: data.isSterilized === HEALTH_SHAPE.isSterilized.Enum.YES,
    isVaccinationMandatory:
      data.vaccination === HEALTH_SHAPE.vaccination.Enum.MANDATORY,
    nextVaccinationDate: data.nextVaccinationDate ?? null,
    screeningFelv: data.screeningFelv,
    screeningFiv: data.screeningFiv,
    sterilizationDate: data.sterilizationDate ?? null,
  }
}

export function getHealthDetailsFromFormData(data: HealthData) {
  return {
    diagnosisDate: data.diagnosisDate ?? null,
    diagnosisVeterinarian: data.diagnosisVeterinarian || null,
    lastDewormingDate: data.lastDewormingDate ?? null,
    lastDewormingProduct: data.lastDewormingProduct || null,
    lastFleaTreatmentDate: data.lastFleaTreatmentDate ?? null,
    lastFleaTreatmentProduct: data.lastFleaTreatmentProduct || null,
    lastVaccinationDate: data.lastVaccinationDate ?? null,
    screeningFelvDate: data.screeningFelvDate ?? null,
    screeningFivDate: data.screeningFivDate ?? null,
  }
}

type FormErrors = {
  fieldErrors: Partial<Record<keyof HealthData, string[]>>
}

export type DefaultHealth = SerializeFrom<
  Pick<
    AnimalDraft,
    | "diagnosis"
    | "gender"
    | "isSterilizationDateUnknown"
    | "isSterilizationMandatory"
    | "isSterilized"
    | "isVaccinationMandatory"
    | "nextVaccinationDate"
    | "screeningFelv"
    | "screeningFiv"
    | "species"
    | "sterilizationDate"
  > &
    Partial<
      Pick<
        Animal,
        | "diagnosisDate"
        | "diagnosisVeterinarian"
        | "lastDewormingDate"
        | "lastDewormingProduct"
        | "lastFleaTreatmentDate"
        | "lastFleaTreatmentProduct"
        | "lastVaccinationDate"
        | "screeningFelvDate"
        | "screeningFivDate"
      >
    > & { diet?: null | DietData }
>

export function HealthFields({
  isCreate = false,
  defaultAnimal,
  errors,
}: {
  /** The other details can only be set once the animal is created. */
  isCreate?: boolean
  defaultAnimal?: null | Partial<DefaultHealth>
  errors?: FormErrors
}) {
  const { NO, NOT_MANDATORY, YES } = HEALTH_SHAPE.isSterilized.Enum

  const [sterilizedState, setSterilizedState] = useState<
    HealthData["isSterilized"]
  >(
    defaultAnimal?.isSterilizationMandatory === false
      ? NOT_MANDATORY
      : defaultAnimal?.isSterilized
        ? YES
        : NO,
  )

  const [isSterilizationDateUnknownState, setIsSterilizationDateUnknownState] =
    useState(defaultAnimal?.isSterilizationDateUnknown ?? false)

  const [isVaccinationMandatoryState, setIsVaccinationMandatoryState] =
    useState(defaultAnimal?.isVaccinationMandatory !== false)

  const containerRef = useRef<HTMLDivElement>(null)

  // Focus the first field having an error.
  useEffect(() => {
    if (errors != null) {
      containerRef.current
        ?.querySelector<HTMLElement>("[data-has-error=true] :is(input,select)")
        ?.focus()
    }
  }, [errors])

  return (
    <div ref={containerRef} className="flex flex-col gap-5">
      <Form.Field>
        <Form.Label>
          Stérilisé <RequiredStar />
        </Form.Label>

        <RadioInputList>
          {[
            { label: "Oui", value: YES },
            { label: "Non", value: NO },
            {
              label: "Non, et ne le sera pas",
              value: NOT_MANDATORY,
              // Too long to share the row on very small screens.
              className: "max-[374px]:basis-full!",
            },
          ].map(({ label, value, className }) => (
            <RadioInput
              key={value}
              label={label}
              className={className}
              name={ActionFormData.keys.isSterilized}
              value={value}
              checked={sterilizedState === value}
              onChange={() => setSterilizedState(value)}
            />
          ))}
        </RadioInputList>
      </Form.Field>

      {sterilizedState === YES ? (
        <DateField
          isPast
          isDisabled={isSterilizationDateUnknownState}
          label="Date de stérilisation"
          name="sterilizationDate"
          defaultValue={defaultAnimal?.sterilizationDate}
          errors={errors}
          alternative={
            <CheckboxInput
              label="Date non connue"
              name={ActionFormData.keys.isSterilizationDateUnknown}
              checked={isSterilizationDateUnknownState}
              onChange={(event) =>
                setIsSterilizationDateUnknownState(event.target.checked)
              }
            />
          }
        />
      ) : null}

      <Separator />

      <Form.Field>
        <Form.Label>
          Vaccination <RequiredStar />
        </Form.Label>

        <RadioInputList>
          <RadioInput
            label="Obligatoire"
            name={ActionFormData.keys.vaccination}
            value={HEALTH_SHAPE.vaccination.Enum.MANDATORY}
            checked={isVaccinationMandatoryState}
            onChange={() => setIsVaccinationMandatoryState(true)}
          />

          <RadioInput
            label="Ne sera pas faite"
            name={ActionFormData.keys.vaccination}
            value={HEALTH_SHAPE.vaccination.Enum.WONT_BE_DONE}
            checked={!isVaccinationMandatoryState}
            onChange={() => setIsVaccinationMandatoryState(false)}
          />
        </RadioInputList>
      </Form.Field>

      <Form.Row>
        {!isCreate ? (
          <DateField
            isPast
            label="Dernière vaccination"
            name="lastVaccinationDate"
            defaultValue={defaultAnimal?.lastVaccinationDate}
            errors={errors}
          />
        ) : null}

        {isVaccinationMandatoryState ? (
          <DateField
            label="Prochaine vaccination"
            name="nextVaccinationDate"
            min={toIsoDateValue(new Date())}
            isRequired={!isCreate && defaultAnimal?.nextVaccinationDate != null}
            defaultValue={defaultAnimal?.nextVaccinationDate}
            errors={errors}
          />
        ) : null}
      </Form.Row>

      {!isCreate ? (
        <>
          <Separator />

          <Form.Row>
            <DateField
              isPast
              label="Dernier vermifuge"
              name="lastDewormingDate"
              defaultValue={defaultAnimal?.lastDewormingDate}
              errors={errors}
            />

            <TextField
              label="Vermifuge utilisé"
              name="lastDewormingProduct"
              defaultValue={defaultAnimal?.lastDewormingProduct}
              errors={errors}
            />
          </Form.Row>

          <Form.Row>
            <DateField
              isPast
              label="Dernier antipuce"
              name="lastFleaTreatmentDate"
              defaultValue={defaultAnimal?.lastFleaTreatmentDate}
              errors={errors}
            />

            <TextField
              label="Antipuce utilisé"
              name="lastFleaTreatmentProduct"
              defaultValue={defaultAnimal?.lastFleaTreatmentProduct}
              errors={errors}
            />
          </Form.Row>
        </>
      ) : null}

      {defaultAnimal?.species === Species.CAT ? (
        <>
          <Separator />

          <Form.Row>
            <ScreeningFields
              label="Dépistage FIV"
              name="screeningFiv"
              defaultResult={defaultAnimal.screeningFiv}
              dateName={isCreate ? undefined : "screeningFivDate"}
              defaultDate={defaultAnimal.screeningFivDate}
              errors={errors}
            />

            <ScreeningFields
              label="Dépistage FeLV"
              name="screeningFelv"
              defaultResult={defaultAnimal.screeningFelv}
              dateName={isCreate ? undefined : "screeningFelvDate"}
              defaultDate={defaultAnimal.screeningFelvDate}
              errors={errors}
            />
          </Form.Row>
        </>
      ) : null}

      {defaultAnimal?.species === Species.DOG ? (
        <>
          <Separator />
          <DiagnosisFields
            isCreate={isCreate}
            defaultAnimal={defaultAnimal}
            errors={errors}
          />
        </>
      ) : null}

      <Separator />

      <DietFields defaultDiet={defaultAnimal?.diet} errors={errors} />
    </div>
  )
}

function ScreeningFields({
  label,
  name,
  defaultResult,
  dateName,
  defaultDate,
  errors,
}: {
  label: string
  name: "screeningFelv" | "screeningFiv"
  defaultResult?: null | ScreeningResult
  dateName?: "screeningFelvDate" | "screeningFivDate"
  defaultDate?: null | string
  errors?: FormErrors
}) {
  const [resultState, setResultState] = useState(
    defaultResult ?? ScreeningResult.UNKNOWN,
  )

  return (
    <div className="flex flex-col gap-5">
      <Form.Field>
        <Form.Label>
          {label} <RequiredStar />
        </Form.Label>

        <RadioInputList>
          {SORTED_SCREENING_RESULTS.map((result) => (
            <RadioInput
              key={result}
              label={SCREENING_RESULT_TRANSLATION[result][Gender.MALE]}
              name={name}
              value={result}
              checked={result === resultState}
              onChange={() => setResultState(result)}
            />
          ))}
        </RadioInputList>
      </Form.Field>

      {dateName != null && resultState !== ScreeningResult.UNKNOWN ? (
        <DateField
          isPast
          label="Date du test"
          name={dateName}
          defaultValue={defaultDate}
          errors={errors}
        />
      ) : null}
    </div>
  )
}

function DiagnosisFields({
  isCreate,
  defaultAnimal,
  errors,
}: {
  isCreate: boolean
  defaultAnimal: Partial<DefaultHealth>
  errors?: FormErrors
}) {
  const [diagnosisState, setDiagnosisState] = useState(
    defaultAnimal.diagnosis ?? Diagnosis.UNKNOWN,
  )

  const isDone =
    diagnosisState === Diagnosis.CATEGORIZED ||
    diagnosisState === Diagnosis.UNCATEGORIZED

  return (
    <>
      <Form.Field>
        <Form.Label>
          Diagnose <RequiredStar />
        </Form.Label>

        <RadioInputList>
          {SORTED_DIAGNOSIS.map((diagnosis) => (
            <RadioInput
              key={diagnosis}
              label={
                DIAGNOSIS_TRANSLATION[diagnosis][
                  defaultAnimal.gender ?? Gender.MALE
                ]
              }
              name={ActionFormData.keys.diagnosis}
              value={diagnosis}
              checked={diagnosis === diagnosisState}
              onChange={() => setDiagnosisState(diagnosis)}
            />
          ))}
        </RadioInputList>
      </Form.Field>

      {!isCreate && isDone ? (
        <Form.Row>
          <DateField
            isPast
            label="Date de la diagnose"
            name="diagnosisDate"
            defaultValue={defaultAnimal.diagnosisDate}
            errors={errors}
          />

          <TextField
            label="Vétérinaire"
            name="diagnosisVeterinarian"
            defaultValue={defaultAnimal.diagnosisVeterinarian}
            errors={errors}
          />
        </Form.Row>
      ) : null}
    </>
  )
}

function DietFields({
  defaultDiet,
  errors,
}: {
  defaultDiet?: null | SerializeFrom<DietData>
  errors?: FormErrors
}) {
  // Stays undefined until the question is answered.
  const [isSpecificState, setIsSpecificState] = useState(
    defaultDiet?.isSpecific,
  )
  const answers = HEALTH_SHAPE.hasSpecificDiet.unwrap().Enum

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
          <TextField
            isRequired
            label="Quoi"
            name="dietFood"
            defaultValue={defaultDiet?.food}
            errors={errors}
          />

          <Form.Row>
            <TextField
              label="Quantité"
              name="dietQuantity"
              defaultValue={defaultDiet?.quantity}
              errors={errors}
            />

            <Form.Field
              data-has-error={errors?.fieldErrors.dietPrescribedBy != null}
            >
              <Form.Label htmlFor={ActionFormData.keys.dietPrescribedBy}>
                Prescrite par
              </Form.Label>
              <Select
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
            <DateField
              label="Depuis"
              name="dietStartDate"
              defaultValue={defaultDiet?.startDate}
              errors={errors}
            />

            <DateField
              label="Jusqu’au"
              name="dietEndDate"
              defaultValue={defaultDiet?.endDate}
              errors={errors}
            />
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

type BaseFieldProps<TName extends keyof HealthData> = {
  label: string
  name: TName
  isRequired?: boolean
  defaultValue?: null | string
  errors?: FormErrors
}

function DateField({
  alternative,
  label,
  name,
  isDisabled = false,
  isPast = false,
  isRequired = false,
  min,
  defaultValue,
  errors,
}: BaseFieldProps<Extract<keyof HealthData, `${string}Date`>> & {
  /** Displayed on the same line as the input. */
  alternative?: React.ReactNode
  isDisabled?: boolean
  /** For something already done. */
  isPast?: boolean
  min?: string
}) {
  const error = errors?.fieldErrors[name]

  return (
    <Form.Field data-has-error={error != null}>
      <Form.Label htmlFor={name}>
        {label} {isRequired ? <RequiredStar /> : null}
      </Form.Label>

      <div className="grid gap-2 min-[375px]:auto-cols-fr min-[375px]:grid-flow-col md:gap-5">
        <Input
          id={name}
          type="date"
          disabled={isDisabled}
          name={name}
          min={min}
          max={isPast ? toIsoDateValue(new Date()) : undefined}
          defaultValue={toIsoDateValue(defaultValue)}
          hasError={error != null}
          aria-describedby={`${name}-error`}
          leftAdornment={
            <Input.Adornment>
              <Icon href="icon-calendar-days-solid" />
            </Input.Adornment>
          }
        />

        {alternative}
      </div>

      {error != null ? (
        <Form.ErrorMessage id={`${name}-error`}>{error}</Form.ErrorMessage>
      ) : null}
    </Form.Field>
  )
}

function TextField({
  label,
  name,
  isRequired = false,
  defaultValue,
  errors,
}: BaseFieldProps<keyof HealthData>) {
  const error = errors?.fieldErrors[name]

  return (
    <Form.Field data-has-error={error != null}>
      <Form.Label htmlFor={name}>
        {label} {isRequired ? <RequiredStar /> : null}
      </Form.Label>

      <Input
        id={name}
        name={name}
        defaultValue={defaultValue ?? undefined}
        hasError={error != null}
        aria-describedby={`${name}-error`}
      />

      {error != null ? (
        <Form.ErrorMessage id={`${name}-error`}>{error}</Form.ErrorMessage>
      ) : null}
    </Form.Field>
  )
}
