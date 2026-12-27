import { cn } from "@animeaux/core"
import * as Dialog from "@radix-ui/react-dialog"

import { Action } from "#i/core/actions.js"
import { Card } from "#i/core/layout/card.js"
import { Icon } from "#i/generated/icon.js"

export function SortAndFiltersFloatingAction({
  totalCount,
  hasSort = false,
  children,
}: {
  totalCount: number
  hasSort?: boolean
  children?: React.ReactNode
}) {
  return (
    <Dialog.Root>
      <Dialog.Trigger className="fixed right-safe-3.75 bottom-safe-16.25 z-20 flex size-12.5 items-center justify-center rounded-full bg-charte-marine shadow-popover-sm transition-[background-color,scale] ease-in-out focus-ring-spaced hover:bg-charte-marine focus-visible:focus-ring active:scale-95 md:hidden">
        <Icon href="icon-filter-solid" className="icon-6.25 text-fond-blanc" />
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay
          className={cn(
            // Use absolute instead of fixed to avoid performances issues when
            // mobile browser's height change due to scroll.
            "absolute",
            "inset-0 z-30 overscroll-none bg-charte-marine/20",
          )}
        />

        <Dialog.Content className="fixed inset-0 z-30 flex flex-col gap-2 overflow-y-auto bg-charte-creme">
          <header className="sticky top-0 z-20 flex min-h-12.5 flex-none items-center gap-2 bg-fond-blanc pt-safe-1 px-safe-4 pb-1">
            <Dialog.Title className="flex-1 text-title-section">
              {hasSort ? "Trier et filtrer" : "Filtrer"}
            </Dialog.Title>

            <Dialog.Close asChild>
              <Action variant="text" className="flex-none">
                Fermer
              </Action>
            </Dialog.Close>
          </header>

          <Card>
            <Card.Content>{children}</Card.Content>
          </Card>

          <footer className="sticky bottom-0 z-20 flex flex-none bg-fond-blanc pt-2 px-safe-4 pb-safe-2">
            <Dialog.Close asChild>
              <Action className="w-full">
                Voir les résultats ({totalCount})
              </Action>
            </Dialog.Close>
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
