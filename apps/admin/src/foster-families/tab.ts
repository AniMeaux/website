import {
  FosterFamilySearchParams,
  FosterFamilyTab,
  FosterFamilyTabSearchParams,
} from "#i/foster-families/search-params.js"

/**
 * Keeps the filters, except the ones that make no sense in the given tab. The
 * page is not kept.
 */
export function createFosterFamilyTabSearchParams(
  searchParams: URLSearchParams,
  tab: FosterFamilyTab,
) {
  const to = new URLSearchParams()
  const filters = FosterFamilySearchParams.parse(searchParams)

  if (tab === FosterFamilyTab.AVAILABLE) {
    filters.availability = new Set()
  }

  FosterFamilySearchParams.set(to, filters)
  FosterFamilyTabSearchParams.set(to, { tab })

  return to
}
