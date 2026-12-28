import type { Except } from "type-fest"

import {
  InputChoice,
  InputsChoices,
} from "#i/core/form-elements/input-choice.js"

export function ToggleInputList({ children }: { children?: React.ReactNode }) {
  return <InputsChoices>{children}</InputsChoices>
}

export function ToggleInput({
  icon,
  iconChecked,
  label,
  type,
  ...rest
}: Except<React.ComponentPropsWithoutRef<"input">, "type"> & {
  icon: React.ReactNode
  iconChecked?: React.ReactNode
  label: React.ReactNode
  type: "checkbox" | "radio"
}) {
  const ChoiceInput =
    type === "checkbox" ? InputChoice.Checkbox : InputChoice.Radio

  return (
    <InputChoice.Root>
      <ChoiceInput {...rest} />

      <InputChoice.Icon
        className={iconChecked != null ? "peer-checked:hidden" : undefined}
      >
        {icon}
      </InputChoice.Icon>

      {iconChecked != null ? (
        <InputChoice.Icon className="peer-not-checked:hidden">
          {iconChecked}
        </InputChoice.Icon>
      ) : null}

      <InputChoice.Label>{label}</InputChoice.Label>
    </InputChoice.Root>
  )
}
