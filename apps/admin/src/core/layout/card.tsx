import { cn } from "@animeaux/core"

export function Card({
  children,
  className,
}: {
  children?: React.ReactNode
  className?: string
}) {
  return (
    <section className={cn(className, "flex flex-col bg-fond-blanc")}>
      {children}
    </section>
  )
}

Card.Header = function CardHeader({
  children,
  className,
  isVertical = false,
}: {
  children?: React.ReactNode
  className?: string
  isVertical?: boolean
}) {
  return (
    <header
      className={cn(
        className,
        "flex flex-none bg-fond-blanc px-4 py-5 md:px-5",
        isVertical ? "flex-col gap-2" : "items-center gap-2 md:gap-5",
      )}
    >
      {children}
    </header>
  )
}

Card.Title = function CardTitle({ children }: { children?: React.ReactNode }) {
  return <h2 className="flex-1 text-title-section">{children}</h2>
}

Card.Content = function CardContent({
  children,
  hasHorizontalScroll = false,
  hasVerticalScroll = false,
  hasListItems = false,
  className,
}: {
  children?: React.ReactNode
  hasHorizontalScroll?: boolean
  hasVerticalScroll?: boolean
  hasListItems?: boolean
  className?: string
}) {
  return (
    <div
      className={cn(
        "@container/card-content flex flex-col gap-2 first:pt-5 last:pb-5 md:gap-5",
        hasHorizontalScroll
          ? "scrollbars-none overflow-x-auto"
          : hasListItems
            ? "px-3 md:px-3"
            : "px-4 md:px-5",
        hasVerticalScroll
          ? "scrollbars-custom flex-1 overflow-y-scroll overscroll-contain"
          : "flex-auto",
        className,
      )}
    >
      {children}
    </div>
  )
}

Card.Footer = function CardFooter({
  children,
  className,
}: {
  children?: React.ReactNode
  className?: string
}) {
  return (
    <footer
      className={cn(
        className,
        "flex flex-none gap-2 bg-fond-blanc px-4 py-5 md:gap-5 md:px-5",
      )}
    >
      {children}
    </footer>
  )
}
