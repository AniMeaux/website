import {
  FosterFamilyAge,
  FosterFamilyAnswer,
  FosterFamilyAvailability,
  FosterFamilyCare,
  FosterFamilyDuration,
  FosterFamilyGarden,
  FosterFamilyHousing,
  FosterFamilyTemperament,
  FosterFamilyType,
  Gender,
  Species,
} from "@animeaux/prisma"
import { SearchParamsIO } from "@animeaux/search-params-io"
import { zu } from "@animeaux/zod-utils"

/**
 * Banned and archived foster families are hidden unless asked otherwise, hidden
 * is therefore represented by the absence of value.
 */
export enum FosterFamilyVisibility {
  ALL = "ALL",
  ONLY = "ONLY",
}

export enum FosterFamilyEmergencies {
  YES = "Y",
  NO = "N",
}

export const FosterFamilySearchParams = SearchParamsIO.create({
  keys: {
    agesToHost: "age",
    careToProvide: "care",
    durationsToHost: "duration",
    gendersToHost: "gender",
    hasVehicle: "vehicle",
    hasYoungChildren: "children",
    temperamentsToHost: "temperament",
    type: "type",
    archived: "archived",
    availability: "a",
    banned: "banned",
    emergencies: "e",
    displayName: "q",
    garden: "garden",
    housing: "housing",
    cities: "city",
    speciesAlreadyPresent: "present",
    speciesToAvoid: "avoid",
    speciesToHost: "host",
    zipCode: "zip",
  },

  parseFunction: (searchParams, keys) => {
    return Schema.parse({
      agesToHost: SearchParamsIO.getValues(searchParams, keys.agesToHost),
      careToProvide: SearchParamsIO.getValues(searchParams, keys.careToProvide),
      durationsToHost: SearchParamsIO.getValues(
        searchParams,
        keys.durationsToHost,
      ),
      gendersToHost: SearchParamsIO.getValues(searchParams, keys.gendersToHost),
      hasVehicle: SearchParamsIO.getValues(searchParams, keys.hasVehicle),
      hasYoungChildren: SearchParamsIO.getValues(
        searchParams,
        keys.hasYoungChildren,
      ),
      temperamentsToHost: SearchParamsIO.getValues(
        searchParams,
        keys.temperamentsToHost,
      ),
      type: SearchParamsIO.getValues(searchParams, keys.type),
      archived: SearchParamsIO.getValue(searchParams, keys.archived),
      availability: SearchParamsIO.getValues(searchParams, keys.availability),
      banned: SearchParamsIO.getValue(searchParams, keys.banned),
      displayName: SearchParamsIO.getValue(searchParams, keys.displayName),
      emergencies: SearchParamsIO.getValues(searchParams, keys.emergencies),
      garden: SearchParamsIO.getValues(searchParams, keys.garden),
      housing: SearchParamsIO.getValues(searchParams, keys.housing),
      cities: SearchParamsIO.getValues(searchParams, keys.cities),
      speciesAlreadyPresent: SearchParamsIO.getValues(
        searchParams,
        keys.speciesAlreadyPresent,
      ),
      speciesToAvoid: SearchParamsIO.getValues(
        searchParams,
        keys.speciesToAvoid,
      ),
      speciesToHost: SearchParamsIO.getValue(searchParams, keys.speciesToHost),
      zipCode: SearchParamsIO.getValue(searchParams, keys.zipCode),
    })
  },

  setFunction: (searchParams, data, keys) => {
    SearchParamsIO.setValues(searchParams, keys.agesToHost, data.agesToHost)

    SearchParamsIO.setValues(
      searchParams,
      keys.careToProvide,
      data.careToProvide,
    )

    SearchParamsIO.setValues(
      searchParams,
      keys.durationsToHost,
      data.durationsToHost,
    )

    SearchParamsIO.setValues(
      searchParams,
      keys.gendersToHost,
      data.gendersToHost,
    )

    SearchParamsIO.setValues(searchParams, keys.hasVehicle, data.hasVehicle)

    SearchParamsIO.setValues(
      searchParams,
      keys.hasYoungChildren,
      data.hasYoungChildren,
    )

    SearchParamsIO.setValues(
      searchParams,
      keys.temperamentsToHost,
      data.temperamentsToHost,
    )

    SearchParamsIO.setValues(searchParams, keys.type, data.type)

    SearchParamsIO.setValues(searchParams, keys.availability, data.availability)

    SearchParamsIO.setValue(searchParams, keys.displayName, data.displayName)

    SearchParamsIO.setValues(searchParams, keys.emergencies, data.emergencies)

    SearchParamsIO.setValues(searchParams, keys.garden, data.garden)

    SearchParamsIO.setValues(searchParams, keys.housing, data.housing)

    SearchParamsIO.setValues(searchParams, keys.cities, data.cities)

    SearchParamsIO.setValues(
      searchParams,
      keys.speciesAlreadyPresent,
      data.speciesAlreadyPresent,
    )

    SearchParamsIO.setValues(
      searchParams,
      keys.speciesToAvoid,
      data.speciesToAvoid,
    )

    SearchParamsIO.setValue(
      searchParams,
      keys.speciesToHost,
      data.speciesToHost,
    )

    SearchParamsIO.setValue(searchParams, keys.zipCode, data.zipCode)

    SearchParamsIO.setValue(searchParams, keys.archived, data.archived)

    SearchParamsIO.setValue(searchParams, keys.banned, data.banned)
  },
})

const Schema = zu.object({
  agesToHost: zu.searchParams.set(zu.searchParams.nativeEnum(FosterFamilyAge)),
  careToProvide: zu.searchParams.set(
    zu.searchParams.nativeEnum(FosterFamilyCare),
  ),
  durationsToHost: zu.searchParams.set(
    zu.searchParams.nativeEnum(FosterFamilyDuration),
  ),
  gendersToHost: zu.searchParams.set(zu.searchParams.nativeEnum(Gender)),
  hasVehicle: zu.searchParams.set(
    zu.searchParams.nativeEnum(FosterFamilyAnswer),
  ),
  hasYoungChildren: zu.searchParams.set(
    zu.searchParams.nativeEnum(FosterFamilyAnswer),
  ),
  temperamentsToHost: zu.searchParams.set(
    zu.searchParams.nativeEnum(FosterFamilyTemperament),
  ),
  type: zu.searchParams.set(zu.searchParams.nativeEnum(FosterFamilyType)),
  archived: zu.searchParams.nativeEnum(FosterFamilyVisibility),
  availability: zu.searchParams.set(
    zu.searchParams.nativeEnum(FosterFamilyAvailability),
  ),
  banned: zu.searchParams.nativeEnum(FosterFamilyVisibility),
  displayName: zu.searchParams.string(),
  emergencies: zu.searchParams.set(
    zu.searchParams.nativeEnum(FosterFamilyEmergencies),
  ),
  garden: zu.searchParams.set(zu.searchParams.nativeEnum(FosterFamilyGarden)),
  housing: zu.searchParams.set(zu.searchParams.nativeEnum(FosterFamilyHousing)),
  cities: zu.searchParams.set(zu.searchParams.string()),
  speciesAlreadyPresent: zu.searchParams.set(
    zu.searchParams.nativeEnum(Species),
  ),
  speciesToAvoid: zu.searchParams.set(zu.searchParams.nativeEnum(Species)),
  speciesToHost: zu.searchParams.nativeEnum(Species),
  zipCode: zu.searchParams
    .string()
    .pipe(zu.string().regex(/^\d+$/).optional().catch(undefined)),
})

export enum FosterFamilyTab {
  ALL = "ALL",
  AVAILABLE = "A",
}

/** Not a filter: it's kept when the filters are cleared. */
export const FosterFamilyTabSearchParams = SearchParamsIO.create({
  keys: { tab: "tab" },

  parseFunction: (searchParams, keys) => {
    const { tab } = FosterFamilyTabSearchParamsSchema.parse({
      tab: SearchParamsIO.getValue(searchParams, keys.tab),
    })

    return { tab: tab ?? FosterFamilyTab.ALL }
  },

  setFunction: (searchParams, data, keys) => {
    SearchParamsIO.setValue(
      searchParams,
      keys.tab,
      data.tab === FosterFamilyTab.ALL ? undefined : data.tab,
    )
  },
})

const FosterFamilyTabSearchParamsSchema = zu.object({
  tab: zu.searchParams.nativeEnum(FosterFamilyTab),
})
