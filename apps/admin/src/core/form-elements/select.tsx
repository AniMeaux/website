import { toBooleanAttribute } from "@animeaux/core"
import { forwardRef } from "react"

import { BaseTextInput } from "#i/core/form-elements/base-text-input.js"
import { Icon } from "#i/generated/icon.js"

export const Select = forwardRef<
  React.ComponentRef<"select">,
  React.ComponentPropsWithoutRef<"select"> & {
    hasError?: boolean
  }
>(function Select({ className, disabled, hasError = false, ...rest }, ref) {
  return (
    <BaseTextInput.Root aria-disabled={disabled} className={className}>
      <BaseTextInput
        asChild
        leftAdornmentCount={0}
        rightAdornmentCount={1}
        className="cursor-pointer"
      >
        <select
          {...rest}
          ref={ref}
          disabled={disabled}
          aria-invalid={toBooleanAttribute(hasError)}
        />
      </BaseTextInput>

      <BaseTextInput.AdornmentContainer
        side="right"
        adornment={
          <BaseTextInput.Adornment>
            <Icon href="icon-angle-down-solid" className="icon-4" />
          </BaseTextInput.Adornment>
        }
      />
    </BaseTextInput.Root>
  )
})
