import type { FosterFamily } from "@animeaux/prisma"
import { FosterFamilyAvailability } from "@animeaux/prisma"
import type { SerializeFrom } from "@remix-run/node"
import { DateTime } from "luxon"
import { useState } from "react"

import { toIsoDateValue } from "#i/core/dates.js"
import { Form } from "#i/core/form-elements/form.js"
import { Input } from "#i/core/form-elements/input.js"
import {
  RadioInput,
  RadioInputList,
} from "#i/core/form-elements/input-choice.js"
import { RequiredStar } from "#i/core/form-elements/required-star.js"
import { ActionFormData } from "#i/foster-families/action-form-data.js"
import {
  AVAILABILITY_TRANSLATION,
  AvailabilityIcon,
  SORTED_AVAILABILITIES,
} from "#i/foster-families/availability.js"
import { InlineChoicesField } from "#i/foster-families/form-fields.js"
import { Icon } from "#i/generated/icon.js"

export function AvailabilityField({
  dateRef,
  defaultFosterFamily,
  errors,
}: {
  dateRef: React.RefObject<HTMLInputElement>
  defaultFosterFamily?: null | SerializeFrom<
    Pick<
      FosterFamily,
      | "availability"
      | "availabilityExpirationDate"
      | "exclusivityReason"
      | "isBanned"
    > & { _count: { fosterAnimals: number } }
  >
  errors?: string[]
}) {
  const [availabilityState, setAvailabilityState] = useState(
    defaultFosterFamily?.availability ?? FosterFamilyAvailability.UNKNOWN,
  )

  const [availabilityExpirationDateState, setAvailabilityExpirationDateState] =
    useState(toIsoDateValue(defaultFosterFamily?.availabilityExpirationDate))

  // Without animals, an exclusive foster family is archived.
  const canBeExclusive =
    defaultFosterFamily != null &&
    (defaultFosterFamily._count.fosterAnimals > 0 ||
      defaultFosterFamily.availability === FosterFamilyAvailability.EXCLUSIVE)

  return (
    <>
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
                disabled={
                  defaultFosterFamily?.isBanned ||
                  (availability === FosterFamilyAvailability.EXCLUSIVE &&
                    !canBeExclusive)
                }
              />
            ))}
          </RadioInputList>

          {defaultFosterFamily?.isBanned ? (
            <Form.HelperMessage>
              La disponibilité d’une famille d’accueil bannie ne peut pas être
              modifiée
            </Form.HelperMessage>
          ) : !canBeExclusive ? (
            <Form.HelperMessage>
              Exclusive : possible une fois qu’elle accueille un animal
            </Form.HelperMessage>
          ) : availabilityState === FosterFamilyAvailability.EXCLUSIVE ? (
            <Form.HelperMessage>
              Elle garde ses animaux, on ne lui en propose plus d’autre. Elle
              sera archivée au départ du dernier.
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

            {/* Grouped so the input is not stretched to the height of the choices. */}
            <div className="flex flex-col gap-1">
              <Input
                ref={dateRef}
                id={ActionFormData.keys.availabilityExpirationDate}
                type="date"
                min={toIsoDateValue(DateTime.now().toJSDate())}
                name={ActionFormData.keys.availabilityExpirationDate}
                value={availabilityExpirationDateState}
                onChange={(event) =>
                  setAvailabilityExpirationDateState(event.target.value)
                }
                hasError={errors != null}
                aria-describedby={
                  errors != null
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

              {errors != null ? (
                <Form.ErrorMessage id="availabilityExpirationDate-error">
                  {errors}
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
            </div>
          </Form.Field>
        ) : null}
      </Form.Row>

      {availabilityState === FosterFamilyAvailability.EXCLUSIVE &&
      !defaultFosterFamily?.isBanned ? (
        <Form.Field>
          <Form.Label htmlFor={ActionFormData.keys.exclusivityReason}>
            Raison de l’exclusivité
          </Form.Label>

          <Input
            id={ActionFormData.keys.exclusivityReason}
            type="text"
            name={ActionFormData.keys.exclusivityReason}
            defaultValue={defaultFosterFamily?.exclusivityReason ?? undefined}
          />
        </Form.Field>
      ) : null}
    </>
  )
}

export function EmergenciesField({
  defaultFosterFamily,
}: {
  defaultFosterFamily?: null | Pick<FosterFamily, "emergencies">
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
