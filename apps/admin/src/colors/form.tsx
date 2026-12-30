import { FormDataDelegate } from "@animeaux/form-data"
import type { Color } from "@animeaux/prisma"
import { ColorPattern, ColorShade } from "@animeaux/prisma"
import { zu } from "@animeaux/zod-utils"
import type { SerializeFrom } from "@remix-run/node"
import type { FetcherWithComponents } from "@remix-run/react"
import { forwardRef, useEffect, useRef, useState } from "react"

import type { ColorAppearance } from "#i/colors/appearance.js"
import {
  canChooseMarkShade,
  COLOR_PATTERN_EXAMPLE,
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
import { InputChoice } from "#i/core/form-elements/input-choice.js"
import { RequiredStar } from "#i/core/form-elements/required-star.js"
import { Card } from "#i/core/layout/card.js"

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
  animalCount = 0,
  cancelFallbackTo,
}: {
  /** Number of animals the change applies to. */
  animalCount?: number
  cancelFallbackTo: string
  defaultColor?: SerializeFrom<ColorAppearance & Pick<Color, "name">>
  fetcher: FetcherWithComponents<{
    errors?: zu.inferFlattenedErrors<typeof ActionFormData.schema>
  }>
}) {
  const isCreate = defaultColor == null
  const nameRef = useRef<HTMLInputElement>(null)
  const patternRef = useRef<HTMLInputElement>(null)
  const mainShadeRef = useRef<HTMLInputElement>(null)
  const markShadeRef = useRef<HTMLInputElement>(null)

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
    <Form asChild className="gap-3! md:max-w-190 md:gap-5!">
      <fetcher.Form method="POST" noValidate>
        <Form.Errors errors={fetcher.data?.errors?.formErrors} />

        <Card className="w-full">
          <Card.Content>
            <Form.Fields className="gap-3">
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

              {animalCount > 0 ? (
                <Form.HelperMessage>
                  {animalCount > 1
                    ? `Le changement s’applique aux ${animalCount} animaux de cette couleur.`
                    : "Le changement s’applique à l’animal de cette couleur."}
                </Form.HelperMessage>
              ) : null}
            </Form.Fields>
          </Card.Content>
        </Card>

        <Card className="w-full">
          <Card.Header>
            <Card.Title>Son illustration</Card.Title>
          </Card.Header>

          <Card.Content>
            <Form.Fields className="gap-3">
              <Form.Field role="radiogroup" aria-labelledby="pattern-label">
                <Form.Label id="pattern-label">
                  Motif <RequiredStar />
                </Form.Label>

                <div className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-2">
                  {SORTED_COLOR_PATTERNS.map((value, index) => (
                    <InputChoice.Root
                      key={value}
                      className="min-w-0! flex-col items-start! gap-1! p-2!"
                    >
                      <InputChoice.Radio
                        ref={index === 0 ? patternRef : null}
                        name={ActionFormData.keys.pattern}
                        value={value}
                        checked={pattern === value}
                        onChange={() => setPattern(value)}
                        aria-describedby="pattern-error"
                      />

                      <ColorSwatch
                        size="md"
                        color={{
                          pattern: value,
                          ...COLOR_PATTERN_EXAMPLE[value],
                        }}
                      />

                      <InputChoice.Label className="text-caption-default">
                        {COLOR_PATTERN_TRANSLATION[value]}
                      </InputChoice.Label>
                    </InputChoice.Root>
                  ))}
                </div>

                {fetcher.data?.errors?.fieldErrors.pattern != null ? (
                  <Form.ErrorMessage id="pattern-error">
                    {fetcher.data.errors.fieldErrors.pattern}
                  </Form.ErrorMessage>
                ) : null}
              </Form.Field>

              <ShadeField
                ref={mainShadeRef}
                label="Teinte principale"
                name={ActionFormData.keys.mainShade}
                value={mainShade}
                onChange={setMainShade}
                errors={fetcher.data?.errors?.fieldErrors.mainShade}
              />

              {pattern != null && canChooseMarkShade(pattern) ? (
                <ShadeField
                  ref={markShadeRef}
                  label="Teinte des marques"
                  name={ActionFormData.keys.markShade}
                  value={markShade}
                  onChange={setMarkShade}
                  errors={fetcher.data?.errors?.fieldErrors.markShade}
                />
              ) : null}

              <Form.HelperMessage>
                Elle aide à choisir la bonne couleur à la création d’un animal.
              </Form.HelperMessage>
            </Form.Fields>
          </Card.Content>
        </Card>

        <Form.Actions className="px-4 md:px-0">
          <Form.CancelAction fallbackTo={cancelFallbackTo} />

          <Action type="submit">
            {isCreate ? "Créer" : "Enregistrer"}
            <Action.Loader isLoading={fetcher.state !== "idle"} />
          </Action>
        </Form.Actions>
      </fetcher.Form>
    </Form>
  )
}

const ShadeField = forwardRef<
  React.ComponentRef<typeof InputChoice.Radio>,
  {
    errors?: string[]
    label: string
    name: string
    onChange: (shade: ColorShade) => void
    value: null | ColorShade
  }
>(function ShadeField({ errors, label, name, onChange, value }, ref) {
  return (
    <Form.Field role="radiogroup" aria-labelledby={`${name}-label`}>
      <span className="flex flex-wrap items-baseline gap-x-2">
        <Form.Label id={`${name}-label`}>
          {label} <RequiredStar />
        </Form.Label>

        {/* Some shades are close to each other, so the chosen one is named. */}
        {value != null ? (
          <span aria-hidden className="text-texte-secondaire">
            {COLOR_SHADE_TRANSLATION[value]}
          </span>
        ) : null}
      </span>

      <div className="flex flex-wrap gap-2">
        {SORTED_COLOR_SHADES.map((shade, index) => (
          <InputChoice.Root
            key={shade}
            title={COLOR_SHADE_TRANSLATION[shade]}
            className="min-w-0! flex-none! p-1!"
          >
            <InputChoice.Radio
              ref={index === 0 ? ref : null}
              name={name}
              value={shade}
              checked={value === shade}
              onChange={() => onChange(shade)}
              aria-label={COLOR_SHADE_TRANSLATION[shade]}
              aria-describedby={`${name}-error`}
            />

            <ColorSwatch
              size="md"
              color={{
                pattern: ColorPattern.SOLID,
                mainShade: shade,
                markShade: null,
              }}
            />
          </InputChoice.Root>
        ))}
      </div>

      {errors != null ? (
        <Form.ErrorMessage id={`${name}-error`}>{errors}</Form.ErrorMessage>
      ) : null}
    </Form.Field>
  )
})
