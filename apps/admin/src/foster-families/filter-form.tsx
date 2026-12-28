import { useOptimisticSearchParams } from "@animeaux/search-params-io"

import {
  GENDER_ICON,
  GENDER_TRANSLATION,
  SORTED_GENDERS,
} from "#i/animals/gender.js"
import {
  SORTED_SPECIES,
  SPECIES_ICON,
  SPECIES_TRANSLATION,
} from "#i/animals/species.js"
import { Filters } from "#i/core/controllers/filters.js"
import { ControlledInput } from "#i/core/form-elements/controlled-input.js"
import { Form } from "#i/core/form-elements/form.js"
import {
  ToggleInput,
  ToggleInputList,
} from "#i/core/form-elements/toggle-input.js"
import {
  AGE_TO_HOST_ICON,
  AGE_TO_HOST_TRANSLATION,
  CARE_TO_PROVIDE_ICON,
  CARE_TO_PROVIDE_TRANSLATION,
  DURATION_TO_HOST_ICON,
  DURATION_TO_HOST_TRANSLATION,
  SORTED_AGES_TO_HOST,
  SORTED_CARE_TO_PROVIDE,
  SORTED_DURATIONS_TO_HOST,
  SORTED_TEMPERAMENTS_TO_HOST,
  TEMPERAMENT_TO_HOST_ICON,
  TEMPERAMENT_TO_HOST_TRANSLATION,
} from "#i/foster-families/acceptance.js"
import {
  ANSWER_ICON,
  ANSWER_TRANSLATION,
  SORTED_ANSWERS,
} from "#i/foster-families/answer.js"
import {
  AVAILABILITY_TRANSLATION,
  AvailabilityIcon,
  SORTED_AVAILABILITIES,
} from "#i/foster-families/availability.js"
import {
  GARDEN_TRANSLATION,
  HOUSING_TRANSLATION,
  ICON_BY_GARDEN,
  ICON_BY_HOUSING,
  SORTED_GARDEN,
  SORTED_HOUSING,
} from "#i/foster-families/housing.js"
import {
  FosterFamilyEmergencies,
  FosterFamilySearchParams,
  FosterFamilyTab,
  FosterFamilyTabSearchParams,
  FosterFamilyVisibility,
} from "#i/foster-families/search-params.js"
import {
  SORTED_TYPES,
  TYPE_ICON,
  TYPE_TRANSLATION,
} from "#i/foster-families/type.js"
import type { IconName } from "#i/generated/icon.js"
import { Icon } from "#i/generated/icon.js"

export function FosterFamilyFilters({
  possibleCities,
}: {
  possibleCities: string[]
}) {
  const [searchParams, setSearchParams] = useOptimisticSearchParams()
  const fosterFamilySearchParams = FosterFamilySearchParams.parse(searchParams)
  const { tab } = FosterFamilyTabSearchParams.parse(searchParams)

  return (
    <Filters>
      {tab !== FosterFamilyTab.ALL ? (
        <input
          type="hidden"
          name={FosterFamilyTabSearchParams.keys.tab}
          value={tab}
        />
      ) : null}

      <Filters.Content>
        <Filters.Filter
          value={FosterFamilySearchParams.keys.displayName}
          label="Nom"
          count={fosterFamilySearchParams.displayName == null ? 0 : 1}
          hiddenContent={
            fosterFamilySearchParams.displayName != null ? (
              <input
                type="hidden"
                name={FosterFamilySearchParams.keys.displayName}
                value={fosterFamilySearchParams.displayName}
              />
            ) : null
          }
        >
          <ControlledInput
            name={FosterFamilySearchParams.keys.displayName}
            value={fosterFamilySearchParams.displayName ?? ""}
            rightAdornment={
              fosterFamilySearchParams.displayName != null ? (
                <ControlledInput.ActionAdornment
                  onClick={() =>
                    setSearchParams((searchParams) => {
                      return FosterFamilySearchParams.set(
                        searchParams,
                        (fosterFamilySearchParams) => ({
                          ...fosterFamilySearchParams,
                          displayName: undefined,
                        }),
                      )
                    })
                  }
                >
                  <Icon href="icon-x-mark-solid" />
                </ControlledInput.ActionAdornment>
              ) : null
            }
          />
        </Filters.Filter>

        <Filters.Filter
          value={FosterFamilySearchParams.keys.availability}
          label="Disponibilités"
          count={
            fosterFamilySearchParams.availability.size +
            (fosterFamilySearchParams.banned == null ? 0 : 1) +
            (fosterFamilySearchParams.archived == null ? 0 : 1)
          }
          hiddenContent={
            <>
              {Array.from(fosterFamilySearchParams.availability).map(
                (availability) => (
                  <input
                    key={availability}
                    type="hidden"
                    name={FosterFamilySearchParams.keys.availability}
                    value={availability}
                  />
                ),
              )}

              {fosterFamilySearchParams.banned != null ? (
                <input
                  type="hidden"
                  name={FosterFamilySearchParams.keys.banned}
                  value={fosterFamilySearchParams.banned}
                />
              ) : null}

              {fosterFamilySearchParams.archived != null ? (
                <input
                  type="hidden"
                  name={FosterFamilySearchParams.keys.archived}
                  value={fosterFamilySearchParams.archived}
                />
              ) : null}
            </>
          }
        >
          <Form.Fields>
            {tab === FosterFamilyTab.ALL ? (
              <Form.Field>
                <Form.Label>Statut</Form.Label>

                <ToggleInputList>
                  {SORTED_AVAILABILITIES.map((availability) => (
                    <ToggleInput
                      key={availability}
                      type="checkbox"
                      label={AVAILABILITY_TRANSLATION[availability]}
                      name={FosterFamilySearchParams.keys.availability}
                      value={availability}
                      icon={<AvailabilityIcon availability={availability} />}
                      checked={fosterFamilySearchParams.availability.has(
                        availability,
                      )}
                      onChange={() => {}}
                    />
                  ))}
                </ToggleInputList>
              </Form.Field>
            ) : null}

            <VisibilityField
              label="FA bannies"
              name={FosterFamilySearchParams.keys.banned}
              value={fosterFamilySearchParams.banned}
            />

            <VisibilityField
              label="FA archivées"
              name={FosterFamilySearchParams.keys.archived}
              value={fosterFamilySearchParams.archived}
            />
          </Form.Fields>
        </Filters.Filter>

        <Filters.Filter
          value={FosterFamilySearchParams.keys.emergencies}
          label="Accueil court terme et urgence"
          count={fosterFamilySearchParams.emergencies.size}
          hiddenContent={Array.from(fosterFamilySearchParams.emergencies).map(
            (emergencies) => (
              <input
                key={emergencies}
                type="hidden"
                name={FosterFamilySearchParams.keys.emergencies}
                value={emergencies}
              />
            ),
          )}
        >
          <ToggleInputList>
            <ToggleInput
              type="checkbox"
              label="Oui"
              name={FosterFamilySearchParams.keys.emergencies}
              value={FosterFamilyEmergencies.YES}
              icon={<Icon href="icon-siren-on-solid" />}
              checked={fosterFamilySearchParams.emergencies.has(
                FosterFamilyEmergencies.YES,
              )}
              onChange={() => {}}
            />

            <ToggleInput
              type="checkbox"
              label="Non"
              name={FosterFamilySearchParams.keys.emergencies}
              value={FosterFamilyEmergencies.NO}
              icon={<Icon href="icon-siren-on-slash-solid" />}
              checked={fosterFamilySearchParams.emergencies.has(
                FosterFamilyEmergencies.NO,
              )}
              onChange={() => {}}
            />
          </ToggleInputList>
        </Filters.Filter>

        <Filters.Filter
          value={FosterFamilySearchParams.keys.speciesToHost}
          label="Espèce à accueillir"
          count={fosterFamilySearchParams.speciesToHost == null ? 0 : 1}
          hiddenContent={
            fosterFamilySearchParams.speciesToHost != null ? (
              <input
                type="hidden"
                name={FosterFamilySearchParams.keys.speciesToHost}
                value={fosterFamilySearchParams.speciesToHost}
              />
            ) : null
          }
        >
          <ToggleInputList>
            {SORTED_SPECIES.map((species) => (
              <ToggleInput
                key={species}
                type="radio"
                label={SPECIES_TRANSLATION[species]}
                name={FosterFamilySearchParams.keys.speciesToHost}
                value={species}
                icon={<Icon href={SPECIES_ICON[species]} />}
                checked={fosterFamilySearchParams.speciesToHost === species}
                onChange={() => {}}
              />
            ))}
          </ToggleInputList>
        </Filters.Filter>

        <ChoicesFilter
          label="Âges acceptés"
          name={FosterFamilySearchParams.keys.agesToHost}
          selected={fosterFamilySearchParams.agesToHost}
          values={SORTED_AGES_TO_HOST}
          translation={AGE_TO_HOST_TRANSLATION}
          getIcon={(age) => AGE_TO_HOST_ICON[age]}
        />

        <ChoicesFilter
          label="Genres acceptés"
          name={FosterFamilySearchParams.keys.gendersToHost}
          selected={fosterFamilySearchParams.gendersToHost}
          values={SORTED_GENDERS}
          translation={GENDER_TRANSLATION}
          getIcon={(gender) => GENDER_ICON[gender].solid}
        />

        <ChoicesFilter
          label="Caractères acceptés"
          name={FosterFamilySearchParams.keys.temperamentsToHost}
          selected={fosterFamilySearchParams.temperamentsToHost}
          values={SORTED_TEMPERAMENTS_TO_HOST}
          translation={TEMPERAMENT_TO_HOST_TRANSLATION}
          getIcon={(temperament) => TEMPERAMENT_TO_HOST_ICON[temperament]}
        />

        <ChoicesFilter
          label="Soins possibles"
          name={FosterFamilySearchParams.keys.careToProvide}
          selected={fosterFamilySearchParams.careToProvide}
          values={SORTED_CARE_TO_PROVIDE}
          translation={CARE_TO_PROVIDE_TRANSLATION}
          getIcon={(care) => CARE_TO_PROVIDE_ICON[care]}
        />

        <ChoicesFilter
          label="Durée d’accueil"
          name={FosterFamilySearchParams.keys.durationsToHost}
          selected={fosterFamilySearchParams.durationsToHost}
          values={SORTED_DURATIONS_TO_HOST}
          translation={DURATION_TO_HOST_TRANSLATION}
          getIcon={(duration) => DURATION_TO_HOST_ICON[duration]}
        />

        <Filters.Filter
          value={FosterFamilySearchParams.keys.speciesAlreadyPresent}
          label="Espèces déjà présentes"
          count={fosterFamilySearchParams.speciesAlreadyPresent.size}
          hiddenContent={Array.from(
            fosterFamilySearchParams.speciesAlreadyPresent,
          ).map((species) => (
            <input
              key={species}
              type="hidden"
              name={FosterFamilySearchParams.keys.speciesAlreadyPresent}
              value={species}
            />
          ))}
        >
          <ToggleInputList>
            {SORTED_SPECIES.map((species) => (
              <ToggleInput
                key={species}
                type="checkbox"
                label={SPECIES_TRANSLATION[species]}
                name={FosterFamilySearchParams.keys.speciesAlreadyPresent}
                value={species}
                icon={<Icon href={SPECIES_ICON[species]} />}
                checked={fosterFamilySearchParams.speciesAlreadyPresent.has(
                  species,
                )}
                onChange={() => {}}
              />
            ))}
          </ToggleInputList>
        </Filters.Filter>

        <Filters.Filter
          value={FosterFamilySearchParams.keys.speciesToAvoid}
          label="Espèces à éviter"
          count={fosterFamilySearchParams.speciesToAvoid.size}
          hiddenContent={Array.from(
            fosterFamilySearchParams.speciesToAvoid,
          ).map((species) => (
            <input
              key={species}
              type="hidden"
              name={FosterFamilySearchParams.keys.speciesToAvoid}
              value={species}
            />
          ))}
        >
          <ToggleInputList>
            {SORTED_SPECIES.map((species) => (
              <ToggleInput
                key={species}
                type="checkbox"
                label={SPECIES_TRANSLATION[species]}
                name={FosterFamilySearchParams.keys.speciesToAvoid}
                value={species}
                icon={<Icon href={SPECIES_ICON[species]} />}
                checked={fosterFamilySearchParams.speciesToAvoid.has(species)}
                onChange={() => {}}
              />
            ))}
          </ToggleInputList>
        </Filters.Filter>

        <ChoicesFilter
          label="Type de famille d’accueil"
          name={FosterFamilySearchParams.keys.type}
          selected={fosterFamilySearchParams.type}
          values={SORTED_TYPES}
          translation={TYPE_TRANSLATION}
          getIcon={(type) => TYPE_ICON[type]}
        />

        <HousingFilter />

        <ChoicesFilter
          label="Enfants de moins de 6 ans"
          name={FosterFamilySearchParams.keys.hasYoungChildren}
          selected={fosterFamilySearchParams.hasYoungChildren}
          values={SORTED_ANSWERS}
          translation={ANSWER_TRANSLATION}
          getIcon={(answer) => ANSWER_ICON[answer]}
        />

        <ChoicesFilter
          label="Véhiculée"
          name={FosterFamilySearchParams.keys.hasVehicle}
          selected={fosterFamilySearchParams.hasVehicle}
          values={SORTED_ANSWERS}
          translation={ANSWER_TRANSLATION}
          getIcon={(answer) => ANSWER_ICON[answer]}
        />

        <Filters.Filter
          value={FosterFamilySearchParams.keys.zipCode}
          label="Département ou code postal"
          count={fosterFamilySearchParams.zipCode == null ? 0 : 1}
          hiddenContent={
            fosterFamilySearchParams.zipCode != null ? (
              <input
                type="hidden"
                name={FosterFamilySearchParams.keys.zipCode}
                value={fosterFamilySearchParams.zipCode}
              />
            ) : null
          }
        >
          <ControlledInput
            name={FosterFamilySearchParams.keys.zipCode}
            value={fosterFamilySearchParams.zipCode ?? ""}
            inputMode="numeric"
            pattern="\d+"
            leftAdornment={
              <ControlledInput.Adornment>
                <Icon href="icon-location-dot-solid" />
              </ControlledInput.Adornment>
            }
            rightAdornment={
              fosterFamilySearchParams.zipCode != null ? (
                <ControlledInput.ActionAdornment
                  onClick={() =>
                    setSearchParams((searchParams) => {
                      return FosterFamilySearchParams.set(
                        searchParams,
                        (fosterFamilySearchParams) => ({
                          ...fosterFamilySearchParams,
                          zipCode: undefined,
                        }),
                      )
                    })
                  }
                >
                  <Icon href="icon-x-mark-solid" />
                </ControlledInput.ActionAdornment>
              ) : null
            }
          />
        </Filters.Filter>

        <Filters.Filter
          value={FosterFamilySearchParams.keys.cities}
          label="Ville"
          count={fosterFamilySearchParams.cities.size}
          hiddenContent={Array.from(fosterFamilySearchParams.cities).map(
            (city) => (
              <input
                key={city}
                type="hidden"
                name={FosterFamilySearchParams.keys.cities}
                value={city}
              />
            ),
          )}
        >
          <ToggleInputList>
            {possibleCities.map((city) => (
              <ToggleInput
                key={city}
                type="checkbox"
                label={city}
                name={FosterFamilySearchParams.keys.cities}
                value={city}
                icon={<Icon href="icon-location-dot-solid" />}
                checked={fosterFamilySearchParams.cities.has(city)}
                onChange={() => {}}
              />
            ))}
          </ToggleInputList>
        </Filters.Filter>
      </Filters.Content>
    </Filters>
  )
}

function ChoicesFilter<TValue extends string>({
  getIcon,
  label,
  name,
  selected,
  translation,
  values,
}: {
  getIcon: (value: TValue) => IconName
  label: string
  name: string
  selected: Set<TValue>
  translation: Record<TValue, string>
  values: TValue[]
}) {
  return (
    <Filters.Filter
      value={name}
      label={label}
      count={selected.size}
      hiddenContent={Array.from(selected).map((value) => (
        <input key={value} type="hidden" name={name} value={value} />
      ))}
    >
      <ToggleInputList>
        {values.map((value) => (
          <ToggleInput
            key={value}
            type="checkbox"
            label={translation[value]}
            name={name}
            value={value}
            icon={<Icon href={getIcon(value)} />}
            checked={selected.has(value)}
            onChange={() => {}}
          />
        ))}
      </ToggleInputList>
    </Filters.Filter>
  )
}

function HousingFilter() {
  const [searchParams] = useOptimisticSearchParams()
  const fosterFamilySearchParams = FosterFamilySearchParams.parse(searchParams)

  return (
    <Filters.Filter
      value={FosterFamilySearchParams.keys.housing}
      label="Logement"
      count={
        fosterFamilySearchParams.housing.size +
        fosterFamilySearchParams.garden.size
      }
      hiddenContent={
        <>
          {Array.from(fosterFamilySearchParams.housing).map((housing) => (
            <input
              key={housing}
              type="hidden"
              name={FosterFamilySearchParams.keys.housing}
              value={housing}
            />
          ))}

          {Array.from(fosterFamilySearchParams.garden).map((garden) => (
            <input
              key={garden}
              type="hidden"
              name={FosterFamilySearchParams.keys.garden}
              value={garden}
            />
          ))}
        </>
      }
    >
      <Form.Fields>
        <Form.Field>
          <Form.Label>Type de logement</Form.Label>

          <ToggleInputList>
            {SORTED_HOUSING.map((housing) => (
              <ToggleInput
                key={housing}
                type="checkbox"
                label={HOUSING_TRANSLATION[housing]}
                name={FosterFamilySearchParams.keys.housing}
                value={housing}
                icon={ICON_BY_HOUSING[housing]}
                checked={fosterFamilySearchParams.housing.has(housing)}
                onChange={() => {}}
              />
            ))}
          </ToggleInputList>
        </Form.Field>

        <Form.Field>
          <Form.Label>Jardin</Form.Label>

          <ToggleInputList>
            {SORTED_GARDEN.map((garden) => (
              <ToggleInput
                key={garden}
                type="checkbox"
                label={GARDEN_TRANSLATION[garden]}
                name={FosterFamilySearchParams.keys.garden}
                value={garden}
                icon={ICON_BY_GARDEN[garden]}
                checked={fosterFamilySearchParams.garden.has(garden)}
                onChange={() => {}}
              />
            ))}
          </ToggleInputList>
        </Form.Field>
      </Form.Fields>
    </Filters.Filter>
  )
}

function VisibilityField({
  label,
  name,
  value,
}: {
  label: string
  name: string
  value: undefined | FosterFamilyVisibility
}) {
  return (
    <Form.Field>
      <Form.Label>{label}</Form.Label>

      <ToggleInputList>
        <ToggleInput
          type="radio"
          label="Masquées"
          name={name}
          value=""
          icon={<Icon href="icon-eye-slash-solid" />}
          checked={value == null}
          onChange={() => {}}
        />

        <ToggleInput
          type="radio"
          label="Affichées avec les autres"
          name={name}
          value={FosterFamilyVisibility.ALL}
          icon={<Icon href="icon-eye-solid" />}
          checked={value === FosterFamilyVisibility.ALL}
          onChange={() => {}}
        />

        <ToggleInput
          type="radio"
          label="Uniquement elles"
          name={name}
          value={FosterFamilyVisibility.ONLY}
          icon={<Icon href="icon-filter-solid" />}
          checked={value === FosterFamilyVisibility.ONLY}
          onChange={() => {}}
        />
      </ToggleInputList>
    </Form.Field>
  )
}
