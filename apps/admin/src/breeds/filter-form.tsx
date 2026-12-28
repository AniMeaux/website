import { useOptimisticSearchParams } from "@animeaux/search-params-io"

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
import {
  ToggleInput,
  ToggleInputList,
} from "#i/core/form-elements/toggle-input.js"
import { Icon } from "#i/generated/icon.js"

export function BreedFilterForm() {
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

      <Filters.Sort
        name={BreedSearchParams.keys.sort}
        value={breedSearchParams.sort}
      >
        <option value={BreedSort.NAME}>Alphabétique</option>

        <option value={BreedSort.ANIMAL_COUNT}>Nombre d’animaux</option>
      </Filters.Sort>

      <Filters.Content>
        <Filters.Filter
          value={BreedSearchParams.keys.species}
          label="Espèces"
          count={breedSearchParams.species.size}
          hiddenContent={Array.from(breedSearchParams.species).map(
            (species) => (
              <input
                key={species}
                type="hidden"
                name={BreedSearchParams.keys.species}
                value={species}
              />
            ),
          )}
        >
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
        </Filters.Filter>

        <Filters.Filter
          value={BreedSearchParams.keys.name}
          label="Nom"
          count={breedSearchParams.name == null ? 0 : 1}
          hiddenContent={
            breedSearchParams.name != null ? (
              <input
                type="hidden"
                name={BreedSearchParams.keys.name}
                value={breedSearchParams.name}
              />
            ) : null
          }
        >
          <ControlledInput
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
        </Filters.Filter>
      </Filters.Content>
    </Filters>
  )
}
