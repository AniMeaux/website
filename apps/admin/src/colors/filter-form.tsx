import { useOptimisticSearchParams } from "@animeaux/search-params-io"
import { useId } from "react"

import { ColorSearchParams, ColorSort } from "#i/colors/search-params.js"
import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { Filters } from "#i/core/controllers/filters.js"
import { ControlledInput } from "#i/core/form-elements/controlled-input.js"
import { Form } from "#i/core/form-elements/form.js"
import { Icon } from "#i/generated/icon.js"

export function ColorFilterForm() {
  const id = useId()
  const [searchParams, setSearchParams] = useOptimisticSearchParams()
  const colorSearchParams = ColorSearchParams.parse(searchParams)

  return (
    <Filters>
      <Filters.Actions>
        <Action asChild variant="secondary">
          <BaseLink replace to={{ search: "" }}>
            Tout effacer
          </BaseLink>
        </Action>
      </Filters.Actions>

      <Form.Field>
        <Form.Label htmlFor={`${id}-name`}>Chercher</Form.Label>

        <ControlledInput
          id={`${id}-name`}
          placeholder="Nom"
          name={ColorSearchParams.keys.name}
          value={colorSearchParams.name ?? ""}
          rightAdornment={
            colorSearchParams.name != null ? (
              <ControlledInput.ActionAdornment
                onClick={() => {
                  setSearchParams((searchParams) => {
                    return ColorSearchParams.set(
                      searchParams,
                      (colorSearchParams) => ({
                        ...colorSearchParams,
                        name: undefined,
                      }),
                    )
                  })
                }}
              >
                <Icon href="icon-x-mark-solid" />
              </ControlledInput.ActionAdornment>
            ) : null
          }
        />
      </Form.Field>

      <Filters.Sort
        name={ColorSearchParams.keys.sort}
        value={colorSearchParams.sort}
      >
        <option value={ColorSort.NAME}>Alphabétique</option>

        <option value={ColorSort.ANIMAL_COUNT}>Nombre d’animaux</option>
      </Filters.Sort>
    </Filters>
  )
}
