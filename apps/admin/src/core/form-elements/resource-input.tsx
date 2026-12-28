import { cn, toBooleanAttribute } from "@animeaux/core"
import * as Dialog from "@radix-ui/react-dialog"
import * as Popover from "@radix-ui/react-popover"
import * as VisuallyHidden from "@radix-ui/react-visually-hidden"
import { forwardRef } from "react"

import { Item } from "#i/core/data-display/item.js"
import {
  HIGHLIGHT_COMPONENTS,
  Markdown,
} from "#i/core/data-display/markdown.js"
import { BaseTextInput } from "#i/core/form-elements/base-text-input.js"
import { Card } from "#i/core/layout/card.js"
import { useScreenSizeCondition } from "#i/core/screen-size.js"
import { Icon } from "#i/generated/icon.js"
import { Breakpoint, Spacing } from "#i/generated/theme.js"

type ResourceInputLayoutProps = {
  isOpened: boolean
  setIsOpened: React.Dispatch<boolean>
  inputTrigger: (
    triggerElement: React.ElementType<
      React.ButtonHTMLAttributes<HTMLButtonElement>
    >,
  ) => React.ReactNode
  content: React.ReactNode
}

export function ResourceInputLayout(props: ResourceInputLayoutProps) {
  const isMedium = useScreenSizeCondition(
    (screenSize) => screenSize >= Breakpoint.value.md,
  )

  const Layout = isMedium ? MediumLayout : SmallLayout

  return <Layout {...props} />
}

function MediumLayout({
  isOpened,
  setIsOpened,
  inputTrigger,
  content,
}: ResourceInputLayoutProps) {
  return (
    <Popover.Root open={isOpened} onOpenChange={setIsOpened}>
      {inputTrigger(Popover.Trigger)}

      <Popover.Portal>
        <Popover.Content
          align="start"
          side="bottom"
          sideOffset={Spacing.unitPx * 2}
          collisionPadding={Spacing.unitPx * 2}
          className="z-20 flex w-(--radix-popover-trigger-width) flex-col rounded-3 bg-fond-blanc shadow-popover-sm out-opacity-0 data-opened:animate-enter data-closed:animate-exit data-top:out-translate-y-5 data-bottom:-out-translate-y-5"
        >
          {content}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

function SmallLayout({
  isOpened,
  setIsOpened,
  inputTrigger,
  content,
}: ResourceInputLayoutProps) {
  return (
    <Dialog.Root open={isOpened} onOpenChange={setIsOpened}>
      {inputTrigger(Dialog.Trigger)}

      <Dialog.Portal>
        <Dialog.Overlay />

        <Dialog.Content className="fixed inset-0 z-30 flex flex-col overflow-y-auto bg-charte-creme">
          <VisuallyHidden.Root>
            <Dialog.Title>Rechercher une couleur</Dialog.Title>
          </VisuallyHidden.Root>

          {content}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

type ResourceComboboxLayoutProps = {
  label: React.ReactNode
  input: (leftAdornment: React.ReactNode) => React.ReactNode
  list: React.ReactNode
}

export function ResourceComboboxLayout(props: ResourceComboboxLayoutProps) {
  const isMedium = useScreenSizeCondition(
    (screenSize) => screenSize >= Breakpoint.value.md,
  )

  const Layout = isMedium ? MediumComboboxLayout : SmallComboboxLayout

  return <Layout {...props} />
}

function MediumComboboxLayout({
  label,
  input,
  list,
}: ResourceComboboxLayoutProps) {
  return (
    <div className="flex flex-col">
      <header className="flex flex-col border-b border-bordure-ligne p-1">
        {label}
        {input(
          <BaseTextInput.Adornment>
            <Icon href="icon-magnifying-glass-solid" />
          </BaseTextInput.Adornment>,
        )}
      </header>

      <section className="flex flex-col p-1">{list}</section>
    </div>
  )
}

function SmallComboboxLayout({
  label,
  input,
  list,
}: ResourceComboboxLayoutProps) {
  return (
    <div className="flex flex-col gap-2">
      <header className="sticky top-0 z-20 flex flex-none flex-col bg-fond-blanc pt-safe-1 px-safe-3 pb-1">
        {label}
        {input(
          <Dialog.Close asChild>
            <BaseTextInput.ActionAdornment>
              <Icon href="icon-angle-left-solid" />
            </BaseTextInput.ActionAdornment>
          </Dialog.Close>,
        )}
      </header>

      <Card className="mx-3 mb-3">
        <Card.Content>{list}</Card.Content>
      </Card>
    </div>
  )
}

export const SuggestionList = forwardRef<
  React.ComponentRef<"ul">,
  React.ComponentPropsWithoutRef<"ul">
>(function ResourceItemList({ className, ...rest }, ref) {
  return <ul {...rest} ref={ref} className={cn(className, "flex flex-col")} />
})

export type SuggestionItemProps = React.ComponentPropsWithoutRef<
  typeof Item.Root
> & {
  isAdditional?: boolean
  isValue?: boolean
  leftAdornment?: React.ReactNode
  // We can't use `children` here because `forwardRef` automatically adds a
  // `children` prop with `React.ReacNode` type.
  label: string
  secondaryLabel?: React.ReactNode
}

export const SuggestionItem = forwardRef<
  React.ComponentRef<typeof Item.Root>,
  SuggestionItemProps
>(function SuggestionItem(
  {
    isAdditional = false,
    isValue = false,
    leftAdornment,
    label,
    secondaryLabel,
    className,
    ...rest
  },
  ref,
) {
  return (
    <Item.Root
      {...rest}
      ref={ref}
      data-is-value={toBooleanAttribute(isValue)}
      data-is-additional={toBooleanAttribute(isAdditional)}
      className={cn(
        className,
        "cursor-pointer aria-selected:bg-charte-creme data-[is-value=true]:bg-charte-creme",
      )}
    >
      <Item.Icon className="text-texte-secondaire group-data-[is-additional=true]:text-texte-lien">
        {isAdditional ? <Icon href="icon-plus-solid" /> : leftAdornment}
      </Item.Icon>

      <Item.Content asChild>
        <span className="group-data-[is-additional=true]:text-texte-lien group-data-[is-value=true]:text-body-emphasis">
          <Markdown components={HIGHLIGHT_COMPONENTS}>{label}</Markdown>
          {secondaryLabel != null ? (
            <span className="text-texte-secondaire"> - {secondaryLabel}</span>
          ) : null}
        </span>
      </Item.Content>

      <Item.Icon className="opacity-0 transition-opacity ease-in-out group-data-[is-value=true]:opacity-100">
        <Icon href="icon-check-solid" className="icon-3.5 text-texte-succes" />
      </Item.Icon>
    </Item.Root>
  )
})

export function NoSuggestion({ children }: { children?: React.ReactNode }) {
  return (
    <li className="flex h-10 flex-col justify-center">
      <p className="text-center text-texte-secondaire">{children}</p>
    </li>
  )
}
