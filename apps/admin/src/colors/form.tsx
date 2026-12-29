import { FormDataDelegate } from "@animeaux/form-data"
import type { Color } from "@animeaux/prisma"
import { ColorPattern, ColorShade } from "@animeaux/prisma"
import { zu } from "@animeaux/zod-utils"
import type { SerializeFrom } from "@remix-run/node"
import type { FetcherWithComponents } from "@remix-run/react"
import { useEffect, useRef, useState } from "react"

import type { ColorAppearance } from "#i/colors/appearance.js"
import {
  canChooseMarkShade,
  COLOR_PATTERN_TRANSLATION,
  COLOR_SHADE_TRANSLATION,
  getMarkShade,
  SORTED_COLOR_PATTERNS,
  SORTED_COLOR_SHADES,
} from "#i/colors/appearance.js"
import { ColorSwatch } from "#i/colors/swatch.js"
import { Action } from "#i/core/actions.js"
import { Form } from "#i/core/form-elements/form.js"
import { Input } from "#i/core/form-elements/input.js"
import { RequiredStar } from "#i/core/form-elements/required-star.js"
import { Select } from "#i/core/form-elements/select.js"

export const ActionFormData = FormDataDelegate.create(
  zu.object({
    name: zu.string().trim().min(1, "Veuillez entrer un nom"),
    pattern: zu.nativeEnum(ColorPattern, {
      errorMap: () => ({ message: "Veuillez choisir un motif" }),
    }),
    mainShade: zu.nativeEnum(ColorShade, {
      errorMap: () => ({ message: "Veuillez choisir une teinte" }),
    }),
    markShade: zu.nativeEnum(ColorShade).optional(),
  }),
)

export function ColorForm({
  defaultColor,
  fetcher,
  cancelFallbackTo,
}: {
  cancelFallbackTo: string
  defaultColor?: SerializeFrom<ColorAppearance & Pick<Color, "name">>
  fetcher: FetcherWithComponents<{
    errors?: zu.inferFlattenedErrors<typeof ActionFormData.schema>
  }>
}) {
  const isCreate = defaultColor == null
  const nameRef = useRef<HTMLInputElement>(null)
  const patternRef = useRef<HTMLSelectElement>(null)
  const mainShadeRef = useRef<HTMLSelectElement>(null)
  const markShadeRef = useRef<HTMLSelectElement>(null)

  const [pattern, setPattern] = useState(defaultColor?.pattern ?? null)
  const [mainShade, setMainShade] = useState(defaultColor?.mainShade ?? null)
  const [markShade, setMarkShade] = useState<ColorShade>(
    defaultColor?.markShade ?? ColorShade.BLACK,
  )

  // Focus the first field having an error.
  useEffect(() => {
    if (fetcher.data?.errors != null) {
      if (fetcher.data.errors.formErrors.length > 0) {
        window.scrollTo({ top: 0 })
      } else if (fetcher.data.errors.fieldErrors.name != null) {
        nameRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.pattern != null) {
        patternRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.mainShade != null) {
        mainShadeRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.markShade != null) {
        markShadeRef.current?.focus()
      }
    }
  }, [fetcher.data?.errors])

  return (
    <Form asChild hasHeader>
      <fetcher.Form method="POST" noValidate>
        <Form.Fields>
          <Form.Errors errors={fetcher.data?.errors?.formErrors} />

          <Form.Field>
            <Form.Label htmlFor={ActionFormData.keys.name}>
              Nom <RequiredStar />
            </Form.Label>

            <Input
              ref={nameRef}
              id={ActionFormData.keys.name}
              type="text"
              name={ActionFormData.keys.name}
              defaultValue={defaultColor?.name}
              hasError={fetcher.data?.errors?.fieldErrors.name != null}
              aria-describedby="name-error"
              leftAdornment={
                <Input.Adornment>
                  <ColorSwatch
                    color={{
                      pattern,
                      mainShade,
                      markShade:
                        pattern == null
                          ? null
                          : getMarkShade(pattern, markShade),
                    }}
                  />
                </Input.Adornment>
              }
            />

            {fetcher.data?.errors?.fieldErrors.name != null ? (
              <Form.ErrorMessage id="name-error">
                {fetcher.data.errors.fieldErrors.name}
              </Form.ErrorMessage>
            ) : null}
          </Form.Field>

          <Form.Field>
            <Form.Label htmlFor={ActionFormData.keys.pattern}>
              Motif <RequiredStar />
            </Form.Label>

            <Select
              ref={patternRef}
              id={ActionFormData.keys.pattern}
              name={ActionFormData.keys.pattern}
              value={pattern ?? ""}
              onChange={(event) => {
                setPattern((event.target.value || null) as null | ColorPattern)
              }}
              hasError={fetcher.data?.errors?.fieldErrors.pattern != null}
              aria-describedby="pattern-error"
            >
              <option value="">Choisir</option>

              {SORTED_COLOR_PATTERNS.map((value) => (
                <option key={value} value={value}>
                  {COLOR_PATTERN_TRANSLATION[value]}
                </option>
              ))}
            </Select>

            {fetcher.data?.errors?.fieldErrors.pattern != null ? (
              <Form.ErrorMessage id="pattern-error">
                {fetcher.data?.errors?.fieldErrors.pattern}
              </Form.ErrorMessage>
            ) : null}
          </Form.Field>

          <Form.Field>
            <Form.Label htmlFor={ActionFormData.keys.mainShade}>
              Teinte principale <RequiredStar />
            </Form.Label>

            <Select
              ref={mainShadeRef}
              id={ActionFormData.keys.mainShade}
              name={ActionFormData.keys.mainShade}
              value={mainShade ?? ""}
              onChange={(event) => {
                setMainShade((event.target.value || null) as null | ColorShade)
              }}
              hasError={fetcher.data?.errors?.fieldErrors.mainShade != null}
              aria-describedby="mainShade-error"
            >
              <option value="">Choisir</option>

              {SORTED_COLOR_SHADES.map((value) => (
                <option key={value} value={value}>
                  {COLOR_SHADE_TRANSLATION[value]}
                </option>
              ))}
            </Select>

            {fetcher.data?.errors?.fieldErrors.mainShade != null ? (
              <Form.ErrorMessage id="mainShade-error">
                {fetcher.data?.errors?.fieldErrors.mainShade}
              </Form.ErrorMessage>
            ) : null}
          </Form.Field>

          {pattern != null && canChooseMarkShade(pattern) ? (
            <Form.Field>
              <Form.Label htmlFor={ActionFormData.keys.markShade}>
                Teinte des marques <RequiredStar />
              </Form.Label>

              <Select
                ref={markShadeRef}
                id={ActionFormData.keys.markShade}
                name={ActionFormData.keys.markShade}
                value={markShade}
                onChange={(event) => {
                  setMarkShade(event.target.value as ColorShade)
                }}
                hasError={fetcher.data?.errors?.fieldErrors.markShade != null}
                aria-describedby="markShade-error"
              >
                {SORTED_COLOR_SHADES.map((value) => (
                  <option key={value} value={value}>
                    {COLOR_SHADE_TRANSLATION[value]}
                  </option>
                ))}
              </Select>

              {fetcher.data?.errors?.fieldErrors.markShade != null ? (
                <Form.ErrorMessage id="markShade-error">
                  {fetcher.data?.errors?.fieldErrors.markShade}
                </Form.ErrorMessage>
              ) : null}
            </Form.Field>
          ) : null}
        </Form.Fields>

        <Form.Actions>
          <Form.CancelAction fallbackTo={cancelFallbackTo} />

          <Action type="submit">{isCreate ? "Créer" : "Enregistrer"}</Action>
        </Form.Actions>
      </fetcher.Form>
    </Form>
  )
}
