import { cn } from "@animeaux/core"
import { Primitive } from "@animeaux/react-primitives"
import { forwardRef } from "react"

export function ItemList({
  className,
  ...rest
}: React.ComponentPropsWithoutRef<typeof Primitive.ul>) {
  return <Primitive.ul {...rest} className={cn("flex flex-col", className)} />
}

export const Item = {
  Root: forwardRef<
    React.ComponentRef<typeof Primitive.li>,
    React.ComponentPropsWithoutRef<typeof Primitive.li>
  >(function Item({ className, ...rest }, ref) {
    return (
      <Primitive.li
        {...rest}
        ref={ref}
        className={cn(
          "group grid w-full grid-flow-col grid-cols-auto-fr rounded-2",
          className,
        )}
      />
    )
  }),

  Icon: function ItemIcon({
    className,
    ...rest
  }: React.ComponentPropsWithoutRef<typeof Primitive.span>) {
    return (
      <Primitive.span
        {...rest}
        className={cn(
          "flex size-10 items-center justify-center icon-5",
          className,
        )}
      />
    )
  },

  Content: function ItemContent({
    className,
    ...rest
  }: React.ComponentPropsWithoutRef<typeof Primitive.p>) {
    return (
      <Primitive.p
        {...rest}
        className={cn("py-2 first:pl-3 last:pr-3", className)}
      />
    )
  },
}

export function SimpleItem({
  icon,
  isLightIcon = false,
  children,
}: {
  icon: React.ReactNode
  isLightIcon?: boolean
  children?: React.ReactNode
}) {
  return (
    <Item.Root>
      <Item.Icon className={isLightIcon ? undefined : "text-texte-secondaire"}>
        {icon}
      </Item.Icon>
      <Item.Content>{children}</Item.Content>
    </Item.Root>
  )
}
