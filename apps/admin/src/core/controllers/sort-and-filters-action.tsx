import { cn } from "@animeaux/core"
import * as Dialog from "@radix-ui/react-dialog"

import { Action } from "#i/core/actions.js"
import { Card } from "#i/core/layout/card.js"

export function SortAndFiltersAction({
  totalCount,
  hasSort = false,
  children,
}: {
  totalCount: number
  hasSort?: boolean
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

          <Card className="mx-3">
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
