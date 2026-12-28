import { FosterFamilyAnswer } from "@animeaux/prisma"
import { useState } from "react"

import { Action } from "#i/core/actions.js"
import { Form } from "#i/core/form-elements/form.js"
import { Select } from "#i/core/form-elements/select.js"
import { ActionFormData } from "#i/foster-families/action-form-data.js"
import { AnswerField } from "#i/foster-families/form-fields.js"
import { getYoungChildBirthYears } from "#i/foster-families/young-children.js"

type Child = { key: number; birthYear: string }

export function YoungChildrenField({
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
    defaultBirthYears.length === 0
      ? [{ key: 0, birthYear: "" }]
      : defaultBirthYears.map((birthYear, index) => ({
          key: index,
          birthYear: String(birthYear),
        })),
  )

  return (
    <>
      <AnswerField
        label="Enfants de moins de 6 ans"
        name={ActionFormData.keys.hasYoungChildren}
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
                  name={ActionFormData.keys.youngChildrenBirthYears}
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
                  aria-describedby="youngChildrenBirthYears-message"
                >
                  <option value="">Choisir une année</option>

                  {getYoungChildBirthYears().map((year) => (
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
                  disabled={children.length === 1}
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
                    key: Math.max(...children.map((child) => child.key)) + 1,
                    birthYear: "",
                  },
                ])
              }
            >
              <Action.Icon href="icon-plus-solid" />
              Ajouter un enfant
            </Action>
          </div>

          <div id="youngChildrenBirthYears-message">
            {errors != null ? (
              <Form.ErrorMessage>
                {Array.from(new Set(errors)).join(". ")}
              </Form.ErrorMessage>
            ) : null}

            <Form.HelperMessage>
              Un enfant est retiré automatiquement après l’année de ses 6 ans
            </Form.HelperMessage>
          </div>
        </Form.Field>
      ) : null}
    </>
  )
}
