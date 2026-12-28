import { createPath } from "@remix-run/react"

import { useLocationState } from "#i/core/location-state.js"

const LIST_SEARCH_KEY = "listSearch"

/**
 * Sends the page and the filters of the list the user comes from, so that the
 * action can go back to it.
 */
export function ListSearchInput() {
  const { listSearch } = useLocationState()

  if (listSearch == null) {
    return null
  }

  return <input type="hidden" name={LIST_SEARCH_KEY} value={listSearch} />
}

export function getListPath(pathname: string, formData: FormData) {
  const listSearch = formData.get(LIST_SEARCH_KEY)

  return createPath({
    pathname,
    search:
      typeof listSearch === "string"
        ? new URLSearchParams(listSearch).toString()
        : "",
  })
}
