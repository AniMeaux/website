import { cn, createHookContext } from "@animeaux/core"
import { Primitive } from "@animeaux/react-primitives"
import { forwardRef } from "react"

import { Pollen } from "#i/core/illustrations/pollen.js"

export const Empty = {
  Root: forwardRef<
    React.ComponentRef<typeof Primitive.section>,
    React.ComponentPropsWithoutRef<typeof Primitive.section> & {
      isCompact?: boolean
    }
  >(function EmptyRoot({ isCompact = false, className, ...props }, ref) {
    return (
      <ContextProvider isCompact={isCompact}>
        <Primitive.section
          {...props}
          ref={ref}
          className={cn(
            "flex w-full flex-col items-center justify-center gap-2 px-5 py-8",
            className,
          )}
        />
      </ContextProvider>
    )
  }),

  Icon: forwardRef<
    React.ComponentRef<typeof Primitive.span>,
    React.ComponentPropsWithoutRef<typeof Primitive.span>
  >(function EmptyIcon({ className, ...props }, ref) {
    const { isCompact } = useContext()

    return (
      <Primitive.span
        {...props}
        ref={ref}
        className={cn(
          "icon-20 leading-none",
          isCompact ? undefined : "md:icon-30",
          className,
        )}
      />
    )
  }),

  Content: forwardRef<
    React.ComponentRef<typeof Primitive.div>,
    React.ComponentPropsWithoutRef<typeof Primitive.div>
  >(function EmptyContent({ className, ...props }, ref) {
    return (
      <Primitive.div
        {...props}
        ref={ref}
        className={cn("flex max-w-100 flex-col gap-2 text-center", className)}
      />
    )
  }),

  Title: forwardRef<
    React.ComponentRef<typeof Primitive.h1>,
    React.ComponentPropsWithoutRef<typeof Primitive.h1>
  >(function EmptyTitle({ className, ...props }, ref) {
    const { isCompact } = useContext()

    return (
      <Primitive.h1
        {...props}
        ref={ref}
        className={cn(
          isCompact ? "text-title-subsection" : "text-title-hero-small",
          className,
        )}
      />
    )
  }),

  Message: Primitive.p,
}

const [ContextProvider, useContext] = createHookContext(
  ({ isCompact }: { isCompact: boolean }) => ({ isCompact }),
)

export function SimpleEmpty({
  title,
  message,
  action,
  isCompact = false,
  isPollenHidden = false,
  titleElementType: TitleElementType = "h1",
  className,
}: {
  title: string
  message: React.ReactNode
  action?: React.ReactNode
  /** Use it for a card displayed among others. */
  isCompact?: boolean
  /** Use it for deceased animals and tables of figures. */
  isPollenHidden?: boolean
  titleElementType?: React.ElementType
  className?: string
}) {
  return (
    <Empty.Root isCompact={isCompact} className={className}>
      {isPollenHidden ? null : (
        <Pollen className={isCompact ? "h-18" : "h-27.5"} />
      )}

      <Empty.Content>
        <Empty.Title asChild>
          <TitleElementType>{title}</TitleElementType>
        </Empty.Title>

        <Empty.Message>{message}</Empty.Message>
      </Empty.Content>

      {action}
    </Empty.Root>
  )
}
