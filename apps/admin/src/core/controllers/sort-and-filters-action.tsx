import { cn } from "@animeaux/core"
import * as Dialog from "@radix-ui/react-dialog"

import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { Card } from "#i/core/layout/card.js"

export function SortAndFiltersAction({
  totalCount,
  hasSort = false,
  listLabel,
  clearSearch,
  resultsLabel = `Voir les résultats (${totalCount})`,
  children,
}: {
  totalCount: number
  hasSort?: boolean
  /** Name of the list to go back to, displayed instead of "Fermer". */
  listLabel?: string
  /**
   * Search parameters to keep when the filters are cleared. When it's defined
   * "Tout effacer" is displayed next to the results button.
   */
  clearSearch?: string
  resultsLabel?: string
  children?: React.ReactNode
}) {
  const title = hasSort ? "Trier et filtrer" : "Filtrer"

  return (
    <Dialog.Root>
      <div className="flex flex-col md:hidden">
        <Dialog.Trigger asChild>
          <Action variant="secondary">
            <Action.Icon href="icon-filter-solid" />
            {title}
          </Action>
        </Dialog.Trigger>
      </div>

      <Dialog.Portal>
        <Dialog.Overlay
          className={cn(
            // Use absolute instead of fixed to avoid performances issues when
            // mobile browser's height change due to scroll.
            "absolute",
            "inset-0 z-30 overscroll-none bg-charte-marine/45",
          )}
        />

        <Dialog.Content className="fixed inset-0 z-30 flex flex-col gap-2 overflow-y-auto bg-charte-creme">
          {listLabel != null ? (
            <header className="flex flex-none flex-col items-start pt-safe-3 px-safe-3">
              <Dialog.Close asChild>
                <Action variant="text">
                  <Action.Icon href="icon-angle-left-solid" />
                  {listLabel}
                </Action>
              </Dialog.Close>

              <Dialog.Title className="text-title-hero-small">
                {title}
              </Dialog.Title>
            </header>
          ) : (
            <header className="sticky top-0 z-20 flex min-h-12.5 flex-none items-center gap-2 bg-fond-blanc pt-safe-1 px-safe-4 pb-1">
              <Dialog.Title className="flex-1 text-title-section">
                {title}
              </Dialog.Title>

              <Dialog.Close asChild>
                <Action variant="text" className="flex-none">
                  Fermer
                </Action>
              </Dialog.Close>
            </header>
          )}

          <Card className="mx-3">
            <Card.Content>{children}</Card.Content>
          </Card>

          <footer
            className={cn(
              "sticky bottom-0 z-20 grid flex-none auto-cols-fr grid-flow-col gap-3",
              listLabel != null
                ? "bg-charte-creme pt-1 px-safe-3 pb-safe-3"
                : "bg-fond-blanc pt-2 px-safe-4 pb-safe-2",
            )}
          >
            {clearSearch != null ? (
              <Action asChild variant="secondary">
                <BaseLink replace to={{ search: clearSearch }}>
                  Tout effacer
                </BaseLink>
              </Action>
            ) : null}

            <Dialog.Close asChild>
              <Action>{resultsLabel}</Action>
            </Dialog.Close>
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
