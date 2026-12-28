import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { SimpleEmpty } from "#i/core/data-display/empty.js"

/** Empty state of a list that can be filtered. */
export function SearchEmpty({
  action,
  isFiltered,
  isPollenHidden,
  message,
  title,
}: {
  /** Displayed when there are no filters to clear. */
  action?: React.ReactNode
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
          <Action asChild>
            <BaseLink to={{ search: "" }}>Tout effacer</BaseLink>
          </Action>
        ) : (
          action
        )
      }
    />
  )
}
