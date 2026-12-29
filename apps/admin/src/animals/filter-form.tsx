import type { FosterFamily, User } from "@animeaux/prisma"
import { Gender, UserGroup } from "@animeaux/prisma"
import { useOptimisticSearchParams } from "@animeaux/search-params-io"
import type { SerializeFrom } from "@remix-run/node"
import { deburr } from "es-toolkit/string"
import { useState } from "react"

import {
  ADOPTION_OPTION_ICON,
  ADOPTION_OPTION_TRANSLATION,
  SORTED_ADOPTION_OPTION,
} from "#i/animals/adoption.js"
import { AGE_ICON, AGE_TRANSLATION, SORTED_AGES } from "#i/animals/age.js"
import {
  GENDER_ICON,
  GENDER_TRANSLATION,
  SORTED_GENDERS,
} from "#i/animals/gender.js"
import {
  PICK_UP_REASON_ICON,
  PICK_UP_REASON_TRANSLATION,
  SORTED_PICK_UP_REASON,
} from "#i/animals/pick-up.js"
import {
  SCREENING_RESULT_ICON,
  SCREENING_RESULT_TRANSLATION,
  SORTED_SCREENING_RESULTS,
} from "#i/animals/screening.js"
import {
  AnimalDietFilter,
  AnimalIdentification,
  AnimalSearchParams,
  AnimalSort,
  AnimalSortSearchParams,
  AnimalSterilization,
  AnimalTab,
  AnimalTabSearchParams,
  AnimalVaccination,
} from "#i/animals/search-params.js"
import {
  DIAGNOSIS_TRANSLATION,
  SORTED_DIAGNOSIS,
} from "#i/animals/situation/diagnosis.js"
import {
  SORTED_SPECIES,
  SPECIES_ICON,
  SPECIES_TRANSLATION,
} from "#i/animals/species.js"
import {
  ACTIVE_ANIMAL_STATUS,
  SORTED_STATUS,
  STATUS_TRANSLATION,
  StatusIcon,
} from "#i/animals/status.js"
import { getAnimalTab } from "#i/animals/tab.js"
import { Filters } from "#i/core/controllers/filters.js"
import { toIsoDateValue } from "#i/core/dates.js"
import { Checkbox } from "#i/core/form-elements/checkbox.js"
import { ControlledInput } from "#i/core/form-elements/controlled-input.js"
import { Form } from "#i/core/form-elements/form.js"
import { Input } from "#i/core/form-elements/input.js"
import {
  ToggleInput,
  ToggleInputList,
} from "#i/core/form-elements/toggle-input.js"
import { FosterFamilyAvatar } from "#i/foster-families/avatar.js"
import { Icon } from "#i/generated/icon.js"
import { UserAvatar } from "#i/users/avatar.js"
import { hasGroups } from "#i/users/groups.js"

export function AnimalFilters({
  currentUser,
  managers,
  fosterFamilies,
  possiblePickUpLocations,
}: {
  currentUser: Pick<User, "groups" | "id">
  managers: Pick<User, "displayName" | "groups" | "id">[]
  fosterFamilies: SerializeFrom<
    Pick<FosterFamily, "availability" | "displayName" | "id">
  >[]
  possiblePickUpLocations: string[]
}) {
  const [searchParams, setSearchParams] = useOptimisticSearchParams()
  const animalSortSearchParams = AnimalSortSearchParams.parse(searchParams)
  const animalSearchParams = AnimalSearchParams.parse(searchParams)

  const tab = getAnimalTab(searchParams, currentUser)

  const isCurrentUserAnimalAdmin = hasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
    UserGroup.VETERINARIAN,
  ])

  // All the animals of the "Les miens" tab have the same manager.
  const canFilterManagers = tab !== AnimalTab.MINE

  return (
    <Filters>
      <input type="hidden" name={AnimalTabSearchParams.keys.tab} value={tab} />

      <Filters.Sort
        name={AnimalSortSearchParams.keys.sort}
        value={animalSortSearchParams.sort}
      >
        <option value={AnimalSort.PICK_UP}>Date de prise en charge</option>

        <option value={AnimalSort.NAME}>Alphabétique</option>

        <option value={AnimalSort.BIRTHDATE}>Date de naissance</option>

        {isCurrentUserAnimalAdmin ? (
          <option value={AnimalSort.VACCINATION}>Date de vaccination</option>
        ) : null}
      </Filters.Sort>

      <Filters.Content defaultOpenedFilter={AnimalSearchParams.keys.species}>
        <Filters.Filter
          value={AnimalSearchParams.keys.species}
          label="Espèces"
          count={animalSearchParams.species.size}
          hiddenContent={Array.from(animalSearchParams.species).map(
            (species) => (
              <input
                key={species}
                type="hidden"
                name={AnimalSearchParams.keys.species}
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
                name={AnimalSearchParams.keys.species}
                value={species}
                icon={<Icon href={SPECIES_ICON[species]} />}
                checked={animalSearchParams.species.has(species)}
                onChange={() => {}}
              />
            ))}
          </ToggleInputList>
        </Filters.Filter>

        <Filters.Filter
          value={AnimalSearchParams.keys.statuses}
          label="Statuts"
          count={animalSearchParams.statuses.size}
          hiddenContent={Array.from(animalSearchParams.statuses).map(
            (status) => (
              <input
                key={status}
                type="hidden"
                name={AnimalSearchParams.keys.statuses}
                value={status}
              />
            ),
          )}
        >
          <ToggleInputList>
            {(tab === AnimalTab.ALL
              ? SORTED_STATUS
              : SORTED_STATUS.filter((status) =>
                  ACTIVE_ANIMAL_STATUS.includes(status),
                )
            ).map((status) => (
              <ToggleInput
                key={status}
                type="checkbox"
                label={STATUS_TRANSLATION[status]}
                name={AnimalSearchParams.keys.statuses}
                value={status}
                icon={<StatusIcon status={status} />}
                checked={animalSearchParams.statuses.has(status)}
                onChange={() => {}}
              />
            ))}
          </ToggleInputList>
        </Filters.Filter>

        <Filters.Filter
          value={AnimalSearchParams.keys.ages}
          label="Âges"
          count={
            (animalSearchParams.birthdateStart == null ? 0 : 1) +
            (animalSearchParams.birthdateEnd == null ? 0 : 1) +
            animalSearchParams.ages.size
          }
          hiddenContent={
            <>
              {animalSearchParams.birthdateStart == null ? null : (
                <input
                  type="hidden"
                  name={AnimalSearchParams.keys.birthdateStart}
                  value={toIsoDateValue(animalSearchParams.birthdateStart)}
                />
              )}
              {animalSearchParams.birthdateEnd == null ? null : (
                <input
                  type="hidden"
                  name={AnimalSearchParams.keys.birthdateEnd}
                  value={toIsoDateValue(animalSearchParams.birthdateEnd)}
                />
              )}
              {Array.from(animalSearchParams.ages).map((age) => (
                <input
                  key={age}
                  type="hidden"
                  name={AnimalSearchParams.keys.ages}
                  value={age}
                />
              ))}
            </>
          }
        >
          <Form.Fields>
            <Form.Field>
              <ToggleInputList>
                {SORTED_AGES.map((age) => (
                  <ToggleInput
                    key={age}
                    type="checkbox"
                    label={AGE_TRANSLATION[age]}
                    name={AnimalSearchParams.keys.ages}
                    value={age}
                    icon={<Icon href={AGE_ICON[age]} />}
                    checked={animalSearchParams.ages.has(age)}
                    onChange={() => {}}
                  />
                ))}
              </ToggleInputList>
            </Form.Field>

            <Form.Field>
              <Form.Label htmlFor={AnimalSearchParams.keys.birthdateStart}>
                Né après le et incluant
              </Form.Label>

              <ControlledInput
                type="date"
                id={AnimalSearchParams.keys.birthdateStart}
                name={AnimalSearchParams.keys.birthdateStart}
                value={toIsoDateValue(animalSearchParams.birthdateStart)}
                leftAdornment={
                  <ControlledInput.Adornment>
                    <Icon href="icon-calendar-days-solid" />
                  </ControlledInput.Adornment>
                }
                rightAdornment={
                  animalSearchParams.birthdateStart != null ? (
                    <ControlledInput.ActionAdornment
                      onClick={() => {
                        setSearchParams((searchParams) => {
                          return AnimalSearchParams.set(
                            searchParams,
                            (animalSearchParams) => ({
                              ...animalSearchParams,
                              birthdateStart: undefined,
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

            <Form.Field>
              <Form.Label htmlFor={AnimalSearchParams.keys.birthdateEnd}>
                Né avant le et incluant
              </Form.Label>

              <ControlledInput
                type="date"
                id={AnimalSearchParams.keys.birthdateEnd}
                name={AnimalSearchParams.keys.birthdateEnd}
                value={toIsoDateValue(animalSearchParams.birthdateEnd)}
                leftAdornment={
                  <ControlledInput.Adornment>
                    <Icon href="icon-calendar-days-solid" />
                  </ControlledInput.Adornment>
                }
                rightAdornment={
                  animalSearchParams.birthdateEnd != null ? (
                    <ControlledInput.ActionAdornment
                      onClick={() => {
                        setSearchParams((searchParams) => {
                          return AnimalSearchParams.set(
                            searchParams,
                            (animalSearchParams) => ({
                              ...animalSearchParams,
                              birthdateEnd: undefined,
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
          </Form.Fields>
        </Filters.Filter>

        <Filters.Filter
          value={AnimalSearchParams.keys.genders}
          label="Genre"
          count={animalSearchParams.genders.size}
          hiddenContent={Array.from(animalSearchParams.genders).map(
            (gender) => (
              <input
                key={gender}
                type="hidden"
                name={AnimalSearchParams.keys.genders}
                value={gender}
              />
            ),
          )}
        >
          <ToggleInputList>
            {SORTED_GENDERS.map((gender) => (
              <ToggleInput
                key={gender}
                type="checkbox"
                label={GENDER_TRANSLATION[gender]}
                name={AnimalSearchParams.keys.genders}
                value={gender}
                icon={<Icon href={GENDER_ICON[gender].solid} />}
                checked={animalSearchParams.genders.has(gender)}
                onChange={() => {}}
              />
            ))}
          </ToggleInputList>
        </Filters.Filter>

        <Filters.Filter
          value={AnimalSearchParams.keys.pickUpLocations}
          label="Prise en charge"
          count={
            animalSearchParams.pickUpReasons.size +
            (animalSearchParams.pickUpDateStart == null ? 0 : 1) +
            (animalSearchParams.pickUpDateEnd == null ? 0 : 1) +
            animalSearchParams.pickUpLocations.size
          }
          hiddenContent={
            <>
              {Array.from(animalSearchParams.pickUpReasons).map(
                (pickUpReason) => (
                  <input
                    key={pickUpReason}
                    type="hidden"
                    name={AnimalSearchParams.keys.pickUpReasons}
                    value={pickUpReason}
                  />
                ),
              )}
              {animalSearchParams.pickUpDateStart == null ? null : (
                <input
                  type="hidden"
                  name={AnimalSearchParams.keys.pickUpDateStart}
                  value={toIsoDateValue(animalSearchParams.pickUpDateStart)}
                />
              )}
              {animalSearchParams.pickUpDateEnd == null ? null : (
                <input
                  type="hidden"
                  name={AnimalSearchParams.keys.pickUpDateEnd}
                  value={toIsoDateValue(animalSearchParams.pickUpDateEnd)}
                />
              )}
              {Array.from(animalSearchParams.pickUpLocations).map(
                (location) => (
                  <input
                    key={location}
                    type="hidden"
                    name={AnimalSearchParams.keys.pickUpLocations}
                    value={location}
                  />
                ),
              )}
            </>
          }
        >
          <Form.Fields>
            <Form.Field>
              <Form.Label>Raison</Form.Label>

              <ToggleInputList>
                {SORTED_PICK_UP_REASON.map((pickUpReason) => (
                  <ToggleInput
                    key={pickUpReason}
                    type="checkbox"
                    label={PICK_UP_REASON_TRANSLATION[pickUpReason]}
                    name={AnimalSearchParams.keys.pickUpReasons}
                    value={pickUpReason}
                    icon={<Icon href={PICK_UP_REASON_ICON[pickUpReason]} />}
                    checked={animalSearchParams.pickUpReasons.has(pickUpReason)}
                    onChange={() => {}}
                  />
                ))}
              </ToggleInputList>
            </Form.Field>

            <Form.Field>
              <Form.Label htmlFor={AnimalSearchParams.keys.pickUpDateStart}>
                Après le et incluant
              </Form.Label>

              <ControlledInput
                type="date"
                id={AnimalSearchParams.keys.pickUpDateStart}
                name={AnimalSearchParams.keys.pickUpDateStart}
                value={toIsoDateValue(animalSearchParams.pickUpDateStart)}
                leftAdornment={
                  <ControlledInput.Adornment>
                    <Icon href="icon-calendar-days-solid" />
                  </ControlledInput.Adornment>
                }
                rightAdornment={
                  animalSearchParams.pickUpDateStart != null ? (
                    <ControlledInput.ActionAdornment
                      onClick={() => {
                        setSearchParams((searchParams) => {
                          return AnimalSearchParams.set(
                            searchParams,
                            (animalSearchParams) => ({
                              ...animalSearchParams,
                              pickUpDateStart: undefined,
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

            <Form.Field>
              <Form.Label htmlFor={AnimalSearchParams.keys.pickUpDateEnd}>
                Avant le et incluant
              </Form.Label>

              <ControlledInput
                type="date"
                id={AnimalSearchParams.keys.pickUpDateEnd}
                name={AnimalSearchParams.keys.pickUpDateEnd}
                value={toIsoDateValue(animalSearchParams.pickUpDateEnd)}
                leftAdornment={
                  <ControlledInput.Adornment>
                    <Icon href="icon-calendar-days-solid" />
                  </ControlledInput.Adornment>
                }
                rightAdornment={
                  animalSearchParams.pickUpDateEnd != null ? (
                    <ControlledInput.ActionAdornment
                      onClick={() => {
                        setSearchParams((searchParams) => {
                          return AnimalSearchParams.set(
                            searchParams,
                            (animalSearchParams) => ({
                              ...animalSearchParams,
                              pickUpDateEnd: undefined,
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

            <PickUpLocationsField
              possiblePickUpLocations={possiblePickUpLocations}
              selectedPickUpLocations={animalSearchParams.pickUpLocations}
            />
          </Form.Fields>
        </Filters.Filter>

        <HealthFilter currentUser={currentUser} />

        <Filters.Filter
          value={AnimalSearchParams.keys.iCadNumber}
          label="Identification"
          count={
            animalSearchParams.identification.size +
            (animalSearchParams.iCadNumber == null ? 0 : 1)
          }
          hiddenContent={
            <>
              {Array.from(animalSearchParams.identification).map(
                (identification) => (
                  <input
                    key={identification}
                    type="hidden"
                    name={AnimalSearchParams.keys.identification}
                    value={identification}
                  />
                ),
              )}
              {animalSearchParams.iCadNumber == null ? null : (
                <input
                  type="hidden"
                  name={AnimalSearchParams.keys.iCadNumber}
                  value={animalSearchParams.iCadNumber}
                />
              )}
            </>
          }
        >
          <Form.Fields>
            <Form.Field>
              <Checkbox
                label="Numéro I-CAD manquant"
                name={AnimalSearchParams.keys.identification}
                value={AnimalIdentification.NO_ICAD_NUMBER}
                checked={animalSearchParams.identification.has(
                  AnimalIdentification.NO_ICAD_NUMBER,
                )}
                onChange={() => {}}
              />
            </Form.Field>

            <Form.Field>
              <Form.Label htmlFor={AnimalSearchParams.keys.iCadNumber}>
                Numéro I-CAD
              </Form.Label>

              <ControlledInput
                name={AnimalSearchParams.keys.iCadNumber}
                value={animalSearchParams.iCadNumber ?? ""}
                rightAdornment={
                  animalSearchParams.iCadNumber != null ? (
                    <ControlledInput.ActionAdornment
                      onClick={() => {
                        setSearchParams((searchParams) => {
                          return AnimalSearchParams.set(
                            searchParams,
                            (animalSearchParams) => ({
                              ...animalSearchParams,
                              iCadNumber: undefined,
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
          </Form.Fields>
        </Filters.Filter>

        {tab === AnimalTab.ALL ? (
          <Filters.Filter
            value={AnimalSearchParams.keys.adoptionOptions}
            label="Adoption"
            count={
              (animalSearchParams.adoptionDateStart == null ? 0 : 1) +
              (animalSearchParams.adoptionDateEnd == null ? 0 : 1) +
              animalSearchParams.adoptionOptions.size
            }
            hiddenContent={
              <>
                {animalSearchParams.adoptionDateStart == null ? null : (
                  <input
                    type="hidden"
                    name={AnimalSearchParams.keys.adoptionDateStart}
                    value={toIsoDateValue(animalSearchParams.adoptionDateStart)}
                  />
                )}
                {animalSearchParams.adoptionDateEnd == null ? null : (
                  <input
                    type="hidden"
                    name={AnimalSearchParams.keys.adoptionDateEnd}
                    value={toIsoDateValue(animalSearchParams.adoptionDateEnd)}
                  />
                )}
                {Array.from(animalSearchParams.adoptionOptions).map(
                  (adoptionOption) => (
                    <input
                      key={adoptionOption}
                      type="hidden"
                      name={AnimalSearchParams.keys.adoptionOptions}
                      value={adoptionOption}
                    />
                  ),
                )}
              </>
            }
          >
            <Form.Fields>
              <Form.Field>
                <ToggleInputList>
                  {SORTED_ADOPTION_OPTION.map((adoptionOption) => (
                    <ToggleInput
                      key={adoptionOption}
                      type="checkbox"
                      label={ADOPTION_OPTION_TRANSLATION[adoptionOption]}
                      name={AnimalSearchParams.keys.adoptionOptions}
                      value={adoptionOption}
                      icon={
                        <Icon href={ADOPTION_OPTION_ICON[adoptionOption]} />
                      }
                      checked={animalSearchParams.adoptionOptions.has(
                        adoptionOption,
                      )}
                      onChange={() => {}}
                    />
                  ))}
                </ToggleInputList>
              </Form.Field>

              <Form.Field>
                <Form.Label htmlFor={AnimalSearchParams.keys.adoptionDateStart}>
                  Adopté après le et incluant
                </Form.Label>

                <ControlledInput
                  type="date"
                  id={AnimalSearchParams.keys.adoptionDateStart}
                  name={AnimalSearchParams.keys.adoptionDateStart}
                  value={toIsoDateValue(animalSearchParams.adoptionDateStart)}
                  leftAdornment={
                    <ControlledInput.Adornment>
                      <Icon href="icon-calendar-days-solid" />
                    </ControlledInput.Adornment>
                  }
                  rightAdornment={
                    animalSearchParams.adoptionDateStart != null ? (
                      <ControlledInput.ActionAdornment
                        onClick={() => {
                          setSearchParams((searchParams) => {
                            return AnimalSearchParams.set(
                              searchParams,
                              (animalSearchParams) => ({
                                ...animalSearchParams,
                                adoptionDateStart: undefined,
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

              <Form.Field>
                <Form.Label htmlFor={AnimalSearchParams.keys.adoptionDateEnd}>
                  Adopté avant le et incluant
                </Form.Label>

                <ControlledInput
                  type="date"
                  id={AnimalSearchParams.keys.adoptionDateEnd}
                  name={AnimalSearchParams.keys.adoptionDateEnd}
                  value={toIsoDateValue(animalSearchParams.adoptionDateEnd)}
                  leftAdornment={
                    <ControlledInput.Adornment>
                      <Icon href="icon-calendar-days-solid" />
                    </ControlledInput.Adornment>
                  }
                  rightAdornment={
                    animalSearchParams.adoptionDateEnd != null ? (
                      <ControlledInput.ActionAdornment
                        onClick={() => {
                          setSearchParams((searchParams) => {
                            return AnimalSearchParams.set(
                              searchParams,
                              (animalSearchParams) => ({
                                ...animalSearchParams,
                                adoptionDateEnd: undefined,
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
            </Form.Fields>
          </Filters.Filter>
        ) : null}

        {fosterFamilies.length > 0 || canFilterManagers ? (
          <Filters.Filter
            value={AnimalSearchParams.keys.fosterFamiliesId}
            label={getFamilyAndManagerLabel({
              hasFosterFamilies: fosterFamilies.length > 0,
              hasManagers: canFilterManagers,
            })}
            count={
              animalSearchParams.fosterFamiliesId.size +
              animalSearchParams.managersId.size
            }
            hiddenContent={
              <>
                {Array.from(animalSearchParams.fosterFamiliesId).map(
                  (fosterFamilyId) => (
                    <input
                      key={fosterFamilyId}
                      type="hidden"
                      name={AnimalSearchParams.keys.fosterFamiliesId}
                      value={fosterFamilyId}
                    />
                  ),
                )}
                {Array.from(animalSearchParams.managersId).map((managerId) => (
                  <input
                    key={managerId}
                    type="hidden"
                    name={AnimalSearchParams.keys.managersId}
                    value={managerId}
                  />
                ))}
              </>
            }
          >
            <Form.Fields>
              {fosterFamilies.length > 0 ? (
                <Form.Field>
                  <Form.Label>Famille d’accueil</Form.Label>
                  <ToggleInputList>
                    {fosterFamilies.map((fosterFamily) => (
                      <ToggleInput
                        key={fosterFamily.id}
                        type="checkbox"
                        label={fosterFamily.displayName}
                        name={AnimalSearchParams.keys.fosterFamiliesId}
                        value={fosterFamily.id}
                        icon={
                          <FosterFamilyAvatar
                            fosterFamily={fosterFamily}
                            size="sm"
                          />
                        }
                        checked={animalSearchParams.fosterFamiliesId.has(
                          fosterFamily.id,
                        )}
                        onChange={() => {}}
                      />
                    ))}
                  </ToggleInputList>
                </Form.Field>
              ) : null}
              {canFilterManagers ? (
                <Form.Field>
                  <Form.Label>Gestionnaire</Form.Label>
                  <ToggleInputList>
                    {managers.map((manager) => (
                      <ToggleInput
                        key={manager.id}
                        type="checkbox"
                        label={manager.displayName}
                        name={AnimalSearchParams.keys.managersId}
                        value={manager.id}
                        icon={<UserAvatar user={manager} size="sm" />}
                        checked={animalSearchParams.managersId.has(manager.id)}
                        onChange={() => {}}
                      />
                    ))}
                  </ToggleInputList>
                </Form.Field>
              ) : null}
            </Form.Fields>
          </Filters.Filter>
        ) : null}

        <Filters.Filter
          value={AnimalSearchParams.keys.nameOrAlias}
          label="Nom ou alias"
          count={animalSearchParams.nameOrAlias == null ? 0 : 1}
          hiddenContent={
            animalSearchParams.nameOrAlias == null ? null : (
              <input
                type="hidden"
                name={AnimalSearchParams.keys.nameOrAlias}
                value={animalSearchParams.nameOrAlias}
              />
            )
          }
        >
          <ControlledInput
            name={AnimalSearchParams.keys.nameOrAlias}
            value={animalSearchParams.nameOrAlias ?? ""}
            rightAdornment={
              animalSearchParams.nameOrAlias != null ? (
                <ControlledInput.ActionAdornment
                  onClick={() => {
                    setSearchParams((searchParams) => {
                      return AnimalSearchParams.set(
                        searchParams,
                        (animalSearchParams) => ({
                          ...animalSearchParams,
                          nameOrAlias: undefined,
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

function getFamilyAndManagerLabel({
  hasFosterFamilies,
  hasManagers,
}: {
  hasFosterFamilies: boolean
  hasManagers: boolean
}) {
  if (hasFosterFamilies && hasManagers) {
    return "Famille d’accueil et gestionnaire"
  }

  return hasFosterFamilies ? "Famille d’accueil" : "Gestionnaire"
}

function HealthFilter({
  currentUser,
}: {
  currentUser: Pick<User, "groups" | "id">
}) {
  const [searchParams, setSearchParams] = useOptimisticSearchParams()
  const animalSearchParams = AnimalSearchParams.parse(searchParams)

  const isCurrentUserAnimalAdmin = hasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
    UserGroup.VETERINARIAN,
  ])

  return (
    <Filters.Filter
      value={AnimalSearchParams.keys.fivResults}
      label="Santé"
      count={
        animalSearchParams.sterilizations.size +
        animalSearchParams.vaccinations.size +
        (animalSearchParams.nextVaccinationDateStart == null ? 0 : 1) +
        (animalSearchParams.nextVaccinationDateEnd == null ? 0 : 1) +
        animalSearchParams.fivResults.size +
        animalSearchParams.felvResults.size +
        animalSearchParams.diagnosis.size +
        animalSearchParams.diets.size
      }
      hiddenContent={
        <>
          {Array.from(animalSearchParams.sterilizations).map((isSterilized) => (
            <input
              key={isSterilized}
              type="hidden"
              name={AnimalSearchParams.keys.sterilizations}
              value={isSterilized}
            />
          ))}

          {Array.from(animalSearchParams.vaccinations).map((vaccination) => (
            <input
              key={vaccination}
              type="hidden"
              name={AnimalSearchParams.keys.vaccinations}
              value={vaccination}
            />
          ))}
          {animalSearchParams.nextVaccinationDateStart == null ? null : (
            <input
              type="hidden"
              name={AnimalSearchParams.keys.nextVaccinationDateStart}
              value={toIsoDateValue(
                animalSearchParams.nextVaccinationDateStart,
              )}
            />
          )}
          {animalSearchParams.nextVaccinationDateEnd == null ? null : (
            <input
              type="hidden"
              name={AnimalSearchParams.keys.nextVaccinationDateEnd}
              value={toIsoDateValue(animalSearchParams.nextVaccinationDateEnd)}
            />
          )}

          {Array.from(animalSearchParams.fivResults).map((result) => (
            <input
              key={result}
              type="hidden"
              name={AnimalSearchParams.keys.fivResults}
              value={result}
            />
          ))}

          {Array.from(animalSearchParams.felvResults).map((result) => (
            <input
              key={result}
              type="hidden"
              name={AnimalSearchParams.keys.felvResults}
              value={result}
            />
          ))}

          {Array.from(animalSearchParams.diagnosis).map((diagnosis) => (
            <input
              key={diagnosis}
              type="hidden"
              name={AnimalSearchParams.keys.diagnosis}
              value={diagnosis}
            />
          ))}

          {Array.from(animalSearchParams.diets).map((diet) => (
            <input
              key={diet}
              type="hidden"
              name={AnimalSearchParams.keys.diets}
              value={diet}
            />
          ))}
        </>
      }
    >
      <Form.Fields>
        {isCurrentUserAnimalAdmin ? (
          <>
            <Form.Field>
              <Form.Label>Stérilisé</Form.Label>
              <ToggleInputList>
                <ToggleInput
                  type="checkbox"
                  label="Oui"
                  name={AnimalSearchParams.keys.sterilizations}
                  value={AnimalSterilization.YES}
                  icon={<Icon href="icon-scissors-solid" />}
                  checked={animalSearchParams.sterilizations.has(
                    AnimalSterilization.YES,
                  )}
                  onChange={() => {}}
                />

                <ToggleInput
                  type="checkbox"
                  label="Non"
                  name={AnimalSearchParams.keys.sterilizations}
                  value={AnimalSterilization.NO}
                  icon={<Icon href="icon-scissors-solid" />}
                  checked={animalSearchParams.sterilizations.has(
                    AnimalSterilization.NO,
                  )}
                  onChange={() => {}}
                />

                <ToggleInput
                  type="checkbox"
                  label="À prévoir"
                  name={AnimalSearchParams.keys.sterilizations}
                  value={AnimalSterilization.TO_PLAN}
                  icon={<Icon href="icon-scissors-solid" />}
                  checked={animalSearchParams.sterilizations.has(
                    AnimalSterilization.TO_PLAN,
                  )}
                  onChange={() => {}}
                />

                <ToggleInput
                  type="checkbox"
                  label="Non, et ne le sera pas"
                  name={AnimalSearchParams.keys.sterilizations}
                  value={AnimalSterilization.NOT_MANDATORY}
                  icon={<Icon href="icon-scissors-solid" />}
                  checked={animalSearchParams.sterilizations.has(
                    AnimalSterilization.NOT_MANDATORY,
                  )}
                  onChange={() => {}}
                />
              </ToggleInputList>
            </Form.Field>

            <Form.Field>
              <Form.Label>Prochaine vaccination</Form.Label>
              <ToggleInputList>
                <ToggleInput
                  type="checkbox"
                  label="Aucune prévue"
                  name={AnimalSearchParams.keys.vaccinations}
                  value={AnimalVaccination.NONE_PLANNED}
                  icon={<Icon href="icon-syringe-solid" />}
                  checked={animalSearchParams.vaccinations.has(
                    AnimalVaccination.NONE_PLANNED,
                  )}
                  onChange={() => {}}
                />

                <ToggleInput
                  type="checkbox"
                  label="Ne sera pas vacciné"
                  name={AnimalSearchParams.keys.vaccinations}
                  value={AnimalVaccination.NOT_MANDATORY}
                  icon={<Icon href="icon-syringe-solid" />}
                  checked={animalSearchParams.vaccinations.has(
                    AnimalVaccination.NOT_MANDATORY,
                  )}
                  onChange={() => {}}
                />
              </ToggleInputList>
            </Form.Field>

            <Form.Field>
              <Form.Label
                htmlFor={AnimalSearchParams.keys.nextVaccinationDateStart}
              >
                Prochaine vaccination après le et incluant
              </Form.Label>

              <ControlledInput
                type="date"
                id={AnimalSearchParams.keys.nextVaccinationDateStart}
                name={AnimalSearchParams.keys.nextVaccinationDateStart}
                value={toIsoDateValue(
                  animalSearchParams.nextVaccinationDateStart,
                )}
                leftAdornment={
                  <ControlledInput.Adornment>
                    <Icon href="icon-calendar-days-solid" />
                  </ControlledInput.Adornment>
                }
                rightAdornment={
                  animalSearchParams.nextVaccinationDateStart != null ? (
                    <ControlledInput.ActionAdornment
                      onClick={() => {
                        setSearchParams((searchParams) => {
                          return AnimalSearchParams.set(
                            searchParams,
                            (animalSearchParams) => ({
                              ...animalSearchParams,
                              nextVaccinationDateStart: undefined,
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

            <Form.Field>
              <Form.Label
                htmlFor={AnimalSearchParams.keys.nextVaccinationDateEnd}
              >
                Prochaine vaccination avant le et incluant
              </Form.Label>

              <ControlledInput
                type="date"
                id={AnimalSearchParams.keys.nextVaccinationDateEnd}
                name={AnimalSearchParams.keys.nextVaccinationDateEnd}
                value={toIsoDateValue(
                  animalSearchParams.nextVaccinationDateEnd,
                )}
                leftAdornment={
                  <ControlledInput.Adornment>
                    <Icon href="icon-calendar-days-solid" />
                  </ControlledInput.Adornment>
                }
                rightAdornment={
                  animalSearchParams.nextVaccinationDateEnd != null ? (
                    <ControlledInput.ActionAdornment
                      onClick={() => {
                        setSearchParams((searchParams) => {
                          return AnimalSearchParams.set(
                            new URLSearchParams(searchParams),
                            (animalSearchParams) => ({
                              ...animalSearchParams,
                              nextVaccinationDateEnd: undefined,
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
          </>
        ) : null}

        <Form.Field>
          <Form.Label>FIV</Form.Label>

          <ToggleInputList>
            {SORTED_SCREENING_RESULTS.map((result) => (
              <ToggleInput
                key={result}
                type="checkbox"
                label={SCREENING_RESULT_TRANSLATION[result][Gender.MALE]}
                name={AnimalSearchParams.keys.fivResults}
                value={result}
                icon={<Icon href={SCREENING_RESULT_ICON[result]} />}
                checked={animalSearchParams.fivResults.has(result)}
                onChange={() => {}}
              />
            ))}
          </ToggleInputList>
        </Form.Field>

        <Form.Field>
          <Form.Label>FeLV</Form.Label>

          <ToggleInputList>
            {SORTED_SCREENING_RESULTS.map((result) => (
              <ToggleInput
                key={result}
                type="checkbox"
                label={SCREENING_RESULT_TRANSLATION[result][Gender.MALE]}
                name={AnimalSearchParams.keys.felvResults}
                value={result}
                icon={<Icon href={SCREENING_RESULT_ICON[result]} />}
                checked={animalSearchParams.felvResults.has(result)}
                onChange={() => {}}
              />
            ))}
          </ToggleInputList>
        </Form.Field>

        {isCurrentUserAnimalAdmin ? (
          <Form.Field>
            <Form.Label>Diagnose</Form.Label>

            <ToggleInputList>
              {SORTED_DIAGNOSIS.map((diagnosis) => (
                <ToggleInput
                  key={diagnosis}
                  type="checkbox"
                  label={DIAGNOSIS_TRANSLATION[diagnosis][Gender.MALE]}
                  name={AnimalSearchParams.keys.diagnosis}
                  value={diagnosis}
                  icon={<Icon href="icon-shield-dog-solid" />}
                  checked={animalSearchParams.diagnosis.has(diagnosis)}
                  onChange={() => {}}
                />
              ))}
            </ToggleInputList>
          </Form.Field>
        ) : null}

        {isCurrentUserAnimalAdmin ? (
          <Form.Field>
            <Form.Label>Alimentation</Form.Label>

            <ToggleInputList>
              <ToggleInput
                type="checkbox"
                label="Alimentation spécifique"
                name={AnimalSearchParams.keys.diets}
                value={AnimalDietFilter.SPECIFIC}
                icon={<Icon href="icon-bowl-food-solid" />}
                checked={animalSearchParams.diets.has(
                  AnimalDietFilter.SPECIFIC,
                )}
                onChange={() => {}}
              />
            </ToggleInputList>
          </Form.Field>
        ) : null}
      </Form.Fields>
    </Filters.Filter>
  )
}

function PickUpLocationsField({
  possiblePickUpLocations,
  selectedPickUpLocations,
}: {
  possiblePickUpLocations: string[]
  selectedPickUpLocations: Set<string>
}) {
  const [search, setSearch] = useState("")
  const normalizedSearch = normalizeForSearch(search)

  // Always keep selected locations: they need to be in the form to be
  // submitted with the other filters.
  const visiblePickUpLocations = possiblePickUpLocations.filter(
    (location) =>
      selectedPickUpLocations.has(location) ||
      normalizeForSearch(location).includes(normalizedSearch),
  )

  return (
    <Form.Field>
      <Form.Label htmlFor="pick-up-location-search">Lieu</Form.Label>

      {/* No `name` as the search is local and must not be in the URL. */}
      <Input
        id="pick-up-location-search"
        type="search"
        placeholder="Rechercher un lieu"
        autoComplete="off"
        value={search}
        onChange={(event) => {
          // Don't submit the filters.
          event.stopPropagation()
          setSearch(event.target.value)
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            // Don't submit the filters.
            event.preventDefault()
          }
        }}
        leftAdornment={
          <Input.Adornment>
            <Icon href="icon-magnifying-glass-solid" />
          </Input.Adornment>
        }
        rightAdornment={
          search !== "" ? (
            <Input.ActionAdornment onClick={() => setSearch("")}>
              <Icon href="icon-x-mark-solid" />
            </Input.ActionAdornment>
          ) : null
        }
      />

      {visiblePickUpLocations.length > 0 ? (
        <ToggleInputList>
          {visiblePickUpLocations.map((location) => (
            <ToggleInput
              key={location}
              type="checkbox"
              label={location}
              name={AnimalSearchParams.keys.pickUpLocations}
              value={location}
              icon={<Icon href="icon-location-dot-solid" />}
              checked={selectedPickUpLocations.has(location)}
              onChange={() => {}}
            />
          ))}
        </ToggleInputList>
      ) : (
        <p className="py-2 text-texte-secondaire">Aucun lieu trouvé</p>
      )}
    </Form.Field>
  )
}

/** Ignore case, accents and punctuation: "cregy les" => "Crégy-lès-Meaux". */
function normalizeForSearch(value: string) {
  return deburr(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
}
