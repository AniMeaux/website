import { Routes } from "#i/core/navigation.js"

const TAB_KEY = "tab"
const HEALTH_TAB = "health"

export function getAnimalHealthTabPath(animalId: string) {
  return `${Routes.animals.id(animalId).toString()}?${TAB_KEY}=${HEALTH_TAB}`
}

export function isAnimalHealthTab(searchParams: URLSearchParams) {
  return searchParams.get(TAB_KEY) === HEALTH_TAB
}
