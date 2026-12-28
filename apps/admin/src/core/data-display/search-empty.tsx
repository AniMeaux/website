import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { SimpleEmpty } from "#i/core/data-display/empty.js"

/** Empty state of a list that can be filtered. */
export function SearchEmpty({
  action,
  clearSearch = "",
  filteredAction,
  isFiltered,
  isPollenHidden,
  message,
  title,
}: {
  /** Displayed when there are no filters to clear. */
  action?: React.ReactNode
  /** Search parameters to keep when the filters are cleared. */
  clearSearch?: string
  /** Displayed next to the button that clears the filters. */
  filteredAction?: React.ReactNode
  isFiltered: boolean
  isPollenHidden?: boolean
  /** Displayed when there are no filters to clear. */
  message: string
  title: string
}) {
  return (
    <SimpleEmpty
      isPollenHidden={isPollenHidden}
      titleElementType="h3"
      title={title}
      message={
        isFiltered ? "Retirez un filtre pour élargir la recherche." : message
      }
      action={
        isFiltered ? (
          <div className="flex flex-wrap justify-center gap-2">
            <Action asChild>
              <BaseLink to={{ search: clearSearch }}>Tout effacer</BaseLink>
            </Action>

            {filteredAction}
          </div>
        ) : (
          action
        )
      }
    />
  )
}
