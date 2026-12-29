import { SearchParamsIO } from "@animeaux/search-params-io"
import { zu } from "@animeaux/zod-utils"

import { HistorySection } from "#i/activity/history/section.js"

export const HISTORY_TAB_KEY = "tab"
export const HISTORY_TAB = "history"

export function getHistoryTabPath(path: string) {
  return `${path}?${HISTORY_TAB_KEY}=${HISTORY_TAB}`
}

export function isHistoryTab(searchParams: URLSearchParams) {
  return searchParams.get(HISTORY_TAB_KEY) === HISTORY_TAB
}

export const HistorySearchParams = SearchParamsIO.create({
  keys: { section: "section" },

  parseFunction: (searchParams, keys) => {
    return HistorySchema.parse({
      section: SearchParamsIO.getValue(searchParams, keys.section),
    })
  },

  setFunction: (searchParams, data, keys) => {
    SearchParamsIO.setValue(searchParams, keys.section, data.section)
  },
})

const HistorySchema = zu.object({
  section: zu.searchParams.nativeEnum(HistorySection),
})
