import { cn } from "@animeaux/core"
import { Primitive } from "@animeaux/react-primitives"

import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { ErrorsInlineHelper } from "#i/core/data-display/errors.js"
import { useLocationState } from "#i/core/location-state.js"
import { useNavigate } from "#i/core/navigation.js"

export function Form({
  className,
  hasHeader = false,
  ...rest
}: React.ComponentPropsWithoutRef<typeof Primitive.form> & {
  hasHeader?: boolean
}) {
  return (
    <Primitive.form
      {...rest}
      className={cn(
        "flex flex-col items-end gap-8",
        hasHeader ? "pt-2 md:pt-0" : undefined,
        className,
      )}
    />
  )
}

/**
 * The cancel action must come first, so it's on the left of the primary one.
 */
Form.Actions = function FormActions({
  className,
  ...rest
}: React.ComponentPropsWithoutRef<typeof Primitive.div>) {
  return (
    <Primitive.div
      {...rest}
      className={cn(
        "flex w-full items-center justify-between gap-2 md:justify-end",
        className,
      )}
    />
  )
}

/**
 * Leaves the form the same way it's left once saved.
 *
 * See: apps/admin/src/core/navigation.ts
 */
Form.CancelAction = function FormCancelAction({
  fallbackTo,
}: {
  fallbackTo: string
}) {
  const { fromApp } = useLocationState()
  const navigate = useNavigate()

  return (
    <Action
      type="button"
      variant="secondary"
      onClick={() => {
        if (fromApp) {
          navigate(-1)
        } else {
          navigate(fallbackTo)
        }
      }}
    >
      Annuler
    </Action>
  )
}

/** Goes back to the previous step of a form with multiple steps. */
Form.PreviousStepAction = function FormPreviousStepAction({
  to,
}: {
  to: string
}) {
  return (
    <Action asChild variant="secondary">
      <BaseLink replace to={to}>
        Retour
      </BaseLink>
    </Action>
  )
}

Form.Fields = function FormFields({
  className,
  ...rest
}: React.ComponentPropsWithoutRef<typeof Primitive.div>) {
  return (
    <Primitive.div
      {...rest}
      className={cn(
        "flex w-full flex-col gap-5 md:[--pair-gap:1.25rem]",
        className,
      )}
    />
  )
}

/**
 * On desktop, fields share the same rows for their label, input and message, so
 * inputs stay aligned when a label takes more than one line.
 *
 * Spaces are margins instead of gaps because the row of messages can be empty.
 */
Form.Row = function FormRow({
  className,
  ...rest
}: React.ComponentPropsWithoutRef<typeof Primitive.div>) {
  return (
    <Primitive.div
      {...rest}
      className={cn(
        "grid auto-cols-fr gap-5 md:grid-flow-col md:grid-rows-[repeat(3,auto)] md:gap-y-0 md:[--pair-gap:0.5rem]",
        "md:*:row-span-3 md:*:grid md:*:grid-cols-1 md:*:grid-rows-subgrid md:*:gap-y-0",
        "md:[&>*>:first-child]:self-end md:[&>*>:not(:first-child)]:mt-1",
        className,
      )}
    />
  )
}

Form.Field = function FormField({
  className,
  isInline = false,
  ...rest
}: React.ComponentPropsWithoutRef<typeof Primitive.div> & {
  isInline?: boolean
}) {
  return (
    <Primitive.div
      {...rest}
      className={cn(
        isInline
          ? "grid min-h-11 grid-flow-col grid-cols-1 items-center gap-3"
          : "flex flex-col gap-1",
        className,
      )}
    />
  )
}

Form.Label = function FormLabel({
  htmlFor,
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof Primitive.label>) {
  const Component = htmlFor == null ? Primitive.span : Primitive.label

  return (
    <Component
      {...props}
      htmlFor={htmlFor}
      className={cn(
        "text-body-emphasis",
        htmlFor != null ? "cursor-pointer" : undefined,
        className,
      )}
    />
  )
}

Form.ErrorMessage = function FormErrorMessage({
  className,
  ...rest
}: React.ComponentPropsWithoutRef<typeof Primitive.p>) {
  return (
    <Primitive.p
      {...rest}
      className={cn("text-caption-default text-texte-danger", className)}
    />
  )
}

Form.HelperMessage = function FormHelperMessage({
  className,
  ...rest
}: React.ComponentPropsWithoutRef<typeof Primitive.p>) {
  return (
    <Primitive.p
      {...rest}
      className={cn("text-caption-default text-texte-secondaire", className)}
    />
  )
}

Form.Errors = ErrorsInlineHelper
