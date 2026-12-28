import type { FosterFamilyAnimal } from "@animeaux/prisma"
import {
  FosterFamilyAnswer,
  Gender,
  ScreeningResult,
  Species,
} from "@animeaux/prisma"
import { useId, useState } from "react"

import { GENDER_TRANSLATION, SORTED_GENDERS } from "#i/animals/gender.js"
import {
  SCREENING_RESULT_TRANSLATION,
  SORTED_SCREENING_RESULTS,
} from "#i/animals/screening.js"
import {
  SORTED_SPECIES,
  SPECIES_ICON,
  SPECIES_TRANSLATION,
} from "#i/animals/species.js"
import { Action } from "#i/core/actions.js"
import { Form } from "#i/core/form-elements/form.js"
import { Input } from "#i/core/form-elements/input.js"
import {
  CheckboxInput,
  CheckboxInputList,
} from "#i/core/form-elements/input-choice.js"
import { RequiredStar } from "#i/core/form-elements/required-star.js"
import { Select } from "#i/core/form-elements/select.js"
import { ActionFormData } from "#i/foster-families/action-form-data.js"
import {
  ANSWER_TRANSLATION,
  SORTED_ANSWERS,
} from "#i/foster-families/answer.js"
import { AnswerField } from "#i/foster-families/form-fields.js"
import { Icon } from "#i/generated/icon.js"

export type DefaultFamilyAnimal = Pick<
  FosterFamilyAnimal,
  | "birthYear"
  | "gender"
  | "isSterilized"
  | "isVaccinated"
  | "screeningFelv"
  | "screeningFiv"
  | "species"
>

type FamilyAnimalState = {
  birthYear: string
  gender: "" | Gender
  isSterilized: FosterFamilyAnswer
  isVaccinated: FosterFamilyAnswer
  key: number
  screeningFelv: ScreeningResult
  screeningFiv: ScreeningResult
  species: "" | Species
}

export function FamilyAnimalsField({
  defaultAnimals = [],
  defaultAnswer = FosterFamilyAnswer.UNKNOWN,
  defaultSpeciesAlreadyPresent = [],
  errors,
}: {
  defaultAnimals?: DefaultFamilyAnimal[]
  defaultAnswer?: FosterFamilyAnswer
  defaultSpeciesAlreadyPresent?: Species[]
  errors?: string[]
}) {
  const [answer, setAnswer] = useState(defaultAnswer)
  const [animals, setAnimals] = useState<FamilyAnimalState[]>(() =>
    defaultAnimals.length === 0
      ? [createAnimal(0)]
      : defaultAnimals.map((animal, index) => ({
          ...animal,
          birthYear: animal.birthYear?.toString() ?? "",
          key: index,
        })),
  )

  return (
    <>
      <AnswerField
        icon="icon-house-chimney-paw-solid"
        label="A ses propres animaux"
        name={ActionFormData.keys.hasFamilyAnimals}
        defaultValue={defaultAnswer}
        onChange={setAnswer}
      />

      <input
        type="hidden"
        name={ActionFormData.keys.familyAnimals}
        value={JSON.stringify(answer === FosterFamilyAnswer.YES ? animals : [])}
      />

      {answer === FosterFamilyAnswer.UNKNOWN ? (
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
                defaultChecked={defaultSpeciesAlreadyPresent.includes(species)}
              />
            ))}
          </CheckboxInputList>

          <Form.HelperMessage>
            En attendant de connaître chaque animal : répondez « Oui » pour les
            ajouter et les compter dans la capacité
          </Form.HelperMessage>
        </Form.Field>
      ) : null}

      {answer === FosterFamilyAnswer.YES ? (
        <Form.Field>
          <Form.Label>Animaux de la famille</Form.Label>

          {errors != null ? (
            <Form.ErrorMessage id="familyAnimals-error">
              {Array.from(new Set(errors)).join(". ")}
            </Form.ErrorMessage>
          ) : null}

          <ul className="flex flex-col gap-2">
            {animals.map((animal, index) => (
              <FamilyAnimalItem
                key={animal.key}
                animal={animal}
                canRemove={animals.length > 1}
                hasErrors={errors != null}
                index={index}
                onChange={(change) =>
                  setAnimals((animals) =>
                    animals.map((other) =>
                      other.key === animal.key
                        ? { ...other, ...change }
                        : other,
                    ),
                  )
                }
                onRemove={() =>
                  setAnimals((animals) =>
                    animals.filter((other) => other.key !== animal.key),
                  )
                }
              />
            ))}
          </ul>

          <Action
            type="button"
            variant="secondary"
            onClick={() =>
              setAnimals((animals) => [
                ...animals,
                createAnimal(
                  Math.max(...animals.map((animal) => animal.key)) + 1,
                ),
              ])
            }
          >
            <Action.Icon href="icon-plus-solid" />
            Ajouter un animal
          </Action>
        </Form.Field>
      ) : null}
    </>
  )
}

function createAnimal(key: number): FamilyAnimalState {
  return {
    birthYear: "",
    gender: "",
    isSterilized: FosterFamilyAnswer.UNKNOWN,
    isVaccinated: FosterFamilyAnswer.UNKNOWN,
    key,
    screeningFelv: ScreeningResult.UNKNOWN,
    screeningFiv: ScreeningResult.UNKNOWN,
    species: "",
  }
}

function FamilyAnimalItem({
  animal,
  canRemove,
  hasErrors,
  index,
  onChange,
  onRemove,
}: {
  animal: FamilyAnimalState
  canRemove: boolean
  hasErrors: boolean
  index: number
  onChange: (change: Partial<FamilyAnimalState>) => void
  onRemove: () => void
}) {
  const id = useId()

  return (
    <li className="flex flex-col gap-3 rounded-3 border border-bordure-ligne p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-body-emphasis">Animal {index + 1}</span>

        <Action
          type="button"
          variant="text"
          color="red"
          aria-label={`Retirer l’animal ${index + 1}`}
          disabled={!canRemove}
          onClick={onRemove}
        >
          Retirer
        </Action>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Form.Field>
          <Form.Label htmlFor={`${id}-species`}>
            Espèce <RequiredStar />
          </Form.Label>

          <Select
            id={`${id}-species`}
            value={animal.species}
            hasError={hasErrors && animal.species === ""}
            onChange={(event) =>
              onChange({ species: event.target.value as "" | Species })
            }
          >
            <option value="">Choisir</option>

            {SORTED_SPECIES.map((species) => (
              <option key={species} value={species}>
                {SPECIES_TRANSLATION[species]}
              </option>
            ))}
          </Select>
        </Form.Field>

        <Form.Field>
          <Form.Label htmlFor={`${id}-gender`}>
            Genre <RequiredStar />
          </Form.Label>

          <Select
            id={`${id}-gender`}
            value={animal.gender}
            hasError={hasErrors && animal.gender === ""}
            onChange={(event) =>
              onChange({ gender: event.target.value as "" | Gender })
            }
          >
            <option value="">Choisir</option>

            {SORTED_GENDERS.map((gender) => (
              <option key={gender} value={gender}>
                {GENDER_TRANSLATION[gender]}
              </option>
            ))}
          </Select>
        </Form.Field>

        <Form.Field className="col-span-2">
          <Form.Label htmlFor={`${id}-birthYear`}>
            Année de naissance
          </Form.Label>

          <Input
            id={`${id}-birthYear`}
            inputMode="numeric"
            placeholder="2020"
            value={animal.birthYear}
            onChange={(event) => onChange({ birthYear: event.target.value })}
          />
        </Form.Field>

        <AnswerSelect
          label="Stérilisé"
          value={animal.isSterilized}
          onChange={(isSterilized) => onChange({ isSterilized })}
        />

        <AnswerSelect
          label="Vacciné"
          value={animal.isVaccinated}
          onChange={(isVaccinated) => onChange({ isVaccinated })}
        />

        {animal.species === Species.CAT ? (
          <>
            <ScreeningSelect
              label="FIV"
              value={animal.screeningFiv}
              onChange={(screeningFiv) => onChange({ screeningFiv })}
            />

            <ScreeningSelect
              label="FeLV"
              value={animal.screeningFelv}
              onChange={(screeningFelv) => onChange({ screeningFelv })}
            />
          </>
        ) : null}
      </div>
    </li>
  )
}

function AnswerSelect({
  label,
  onChange,
  value,
}: {
  label: string
  onChange: (answer: FosterFamilyAnswer) => void
  value: FosterFamilyAnswer
}) {
  const id = useId()

  return (
    <Form.Field>
      <Form.Label htmlFor={id}>{label}</Form.Label>

      <Select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value as FosterFamilyAnswer)}
      >
        {SORTED_ANSWERS.map((answer) => (
          <option key={answer} value={answer}>
            {ANSWER_TRANSLATION[answer]}
          </option>
        ))}
      </Select>
    </Form.Field>
  )
}

function ScreeningSelect({
  label,
  onChange,
  value,
}: {
  label: string
  onChange: (result: ScreeningResult) => void
  value: ScreeningResult
}) {
  const id = useId()

  return (
    <Form.Field>
      <Form.Label htmlFor={id}>{label}</Form.Label>

      <Select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value as ScreeningResult)}
      >
        {SORTED_SCREENING_RESULTS.map((result) => (
          <option key={result} value={result}>
            {SCREENING_RESULT_TRANSLATION[result][Gender.MALE]}
          </option>
        ))}
      </Select>
    </Form.Field>
  )
}
