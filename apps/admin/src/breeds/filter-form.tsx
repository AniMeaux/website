import { useOptimisticSearchParams } from "@animeaux/search-params-io"
import { useId } from "react"

import {
  SORTED_SPECIES,
  SPECIES_ICON,
  SPECIES_TRANSLATION,
} from "#i/animals/species.js"
import { BreedSearchParams, BreedSort } from "#i/breeds/search-params.js"
import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { Filters } from "#i/core/controllers/filters.js"
import { ControlledInput } from "#i/core/form-elements/controlled-input.js"
import { Form } from "#i/core/form-elements/form.js"
import {
  ToggleInput,
  ToggleInputList,
} from "#i/core/form-elements/toggle-input.js"
import { Icon } from "#i/generated/icon.js"

export function BreedFilterForm() {
  const id = useId()
  const [searchParams, setSearchParams] = useOptimisticSearchParams()
  const breedSearchParams = BreedSearchParams.parse(searchParams)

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
          name={BreedSearchParams.keys.name}
          value={breedSearchParams.name ?? ""}
          rightAdornment={
            breedSearchParams.name != null ? (
              <ControlledInput.ActionAdornment
                onClick={() => {
                  setSearchParams((searchParams) => {
                    return BreedSearchParams.set(
                      searchParams,
                      (breedSearchParams) => ({
                        ...breedSearchParams,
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
        name={BreedSearchParams.keys.sort}
        value={breedSearchParams.sort}
      >
        <option value={BreedSort.NAME}>Alphabétique</option>

        <option value={BreedSort.ANIMAL_COUNT}>Nombre d’animaux</option>
      </Filters.Sort>

      <Form.Field role="group" aria-labelledby={`${id}-species`}>
        <Form.Label id={`${id}-species`}>Espèces</Form.Label>

        <ToggleInputList>
          {SORTED_SPECIES.map((species) => (
            <ToggleInput
              key={species}
              type="checkbox"
              label={SPECIES_TRANSLATION[species]}
              name={BreedSearchParams.keys.species}
              value={species}
              icon={<Icon href={SPECIES_ICON[species]} />}
              checked={breedSearchParams.species.has(species)}
              onChange={() => {}}
            />
          ))}
        </ToggleInputList>
      </Form.Field>
    </Filters>
  )
}
