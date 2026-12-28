import { FosterFamilyAnswer } from "@animeaux/prisma"
import { useState } from "react"

import { Action } from "#i/core/actions.js"
import { DenseHelper } from "#i/core/data-display/helper.js"
import { Form } from "#i/core/form-elements/form.js"
import { Select } from "#i/core/form-elements/select.js"
import { ActionFormData } from "#i/foster-families/action-form-data.js"
import {
  getChildBirthYearsToChoose,
  getYoungChildCount,
  getYoungChildrenLabel,
} from "#i/foster-families/children.js"
import { AnswerField } from "#i/foster-families/form-fields.js"

type Child = { key: number; birthYear: string }

export function ChildrenField({
  defaultAnswer = FosterFamilyAnswer.UNKNOWN,
  defaultBirthYears = [],
  errors,
}: {
  defaultAnswer?: FosterFamilyAnswer
  defaultBirthYears?: number[]
  errors?: string[]
}) {
  const [answer, setAnswer] = useState(defaultAnswer)
  const [children, setChildren] = useState<Child[]>(() =>
    defaultBirthYears.map((birthYear, index) => ({
      key: index,
      birthYear: String(birthYear),
    })),
  )
  const youngChildCount = getYoungChildCount({
    childrenBirthYears: children.map((child) => Number(child.birthYear)),
  })

  return (
    <>
      <AnswerField
        icon="icon-baby-solid"
        label="Enfants au foyer"
        name={ActionFormData.keys.hasChildren}
        defaultValue={defaultAnswer}
        onChange={setAnswer}
      />

      {answer === FosterFamilyAnswer.YES ? (
        <Form.Field>
          <Form.Label>Année de naissance de chaque enfant</Form.Label>

          <div className="flex flex-col gap-2">
            {children.map((child, index) => (
              <div
                key={child.key}
                className="grid grid-cols-fr-auto items-center gap-1"
              >
                <Select
                  aria-label={`Année de naissance de l’enfant ${index + 1}`}
                  name={ActionFormData.keys.childrenBirthYears}
                  value={child.birthYear}
                  onChange={(event) => {
                    const birthYear = event.target.value

                    setChildren((children) =>
                      children.map((other) =>
                        other.key === child.key
                          ? { ...other, birthYear }
                          : other,
                      ),
                    )
                  }}
                  hasError={errors != null && child.birthYear === ""}
                  aria-describedby="childrenBirthYears-message"
                >
                  <option value="">Choisir une année</option>

                  {getYears(child.birthYear).map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </Select>

                <Action
                  type="button"
                  isIconOnly
                  variant="soft"
                  aria-label={`Retirer l’enfant ${index + 1}`}
                  onClick={() =>
                    setChildren((children) =>
                      children.filter((other) => other.key !== child.key),
                    )
                  }
                >
                  <Action.Icon href="icon-x-mark-solid" />
                </Action>
              </div>
            ))}

            <Action
              type="button"
              variant="secondary"
              onClick={() =>
                setChildren((children) => [
                  ...children,
                  {
                    key:
                      Math.max(-1, ...children.map((child) => child.key)) + 1,
                    birthYear: "",
                  },
                ])
              }
            >
              <Action.Icon href="icon-plus-solid" />
              Ajouter un enfant
            </Action>
          </div>

          <div id="childrenBirthYears-message">
            {errors != null ? (
              <Form.ErrorMessage>
                {Array.from(new Set(errors)).join(". ")}
              </Form.ErrorMessage>
            ) : (
              <Form.HelperMessage>
                Facultatif : à ajouter quand vous connaissez leur âge
              </Form.HelperMessage>
            )}
          </div>

          {youngChildCount > 0 ? (
            <DenseHelper variant="warning">
              {getYoungChildrenLabel(youngChildCount)}
            </DenseHelper>
          ) : null}
        </Form.Field>
      ) : null}
    </>
  )
}

/** Keeps the saved year, even when it's too old to be proposed. */
function getYears(birthYear: string) {
  const years = getChildBirthYearsToChoose()

  return birthYear === "" || years.includes(Number(birthYear))
    ? years
    : [...years, Number(birthYear)]
}
