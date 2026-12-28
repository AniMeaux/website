import { useOptimisticSearchParams } from "@animeaux/search-params-io"

import { ColorSearchParams, ColorSort } from "#i/colors/search-params.js"
import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { Filters } from "#i/core/controllers/filters.js"
import { ControlledInput } from "#i/core/form-elements/controlled-input.js"
import { Icon } from "#i/generated/icon.js"

export function ColorFilterForm() {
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

      <Filters.Sort
        name={ColorSearchParams.keys.sort}
        value={colorSearchParams.sort}
      >
        <option value={ColorSort.NAME}>Alphabétique</option>

        <option value={ColorSort.ANIMAL_COUNT}>Nombre d’animaux</option>
      </Filters.Sort>

      <Filters.Content>
        <Filters.Filter
          value={ColorSearchParams.keys.name}
          label="Nom"
          count={colorSearchParams.name == null ? 0 : 1}
          hiddenContent={
            colorSearchParams.name != null ? (
              <input
                type="hidden"
                name={ColorSearchParams.keys.name}
                value={colorSearchParams.name}
              />
            ) : null
          }
        >
          <ControlledInput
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
        </Filters.Filter>
      </Filters.Content>
    </Filters>
  )
}
