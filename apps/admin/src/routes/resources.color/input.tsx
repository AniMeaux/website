import { toBooleanAttribute } from "@animeaux/core"
import type { Color } from "@animeaux/prisma"
import * as VisuallyHidden from "@radix-ui/react-visually-hidden"
import type { SerializeFrom } from "@remix-run/node"
import { useFetcher } from "@remix-run/react"
import { useCombobox } from "downshift"
import { createPath } from "history"
import { forwardRef, useEffect, useState } from "react"

import type { ColorAppearance } from "#i/colors/appearance.js"
import { ColorSearchParams } from "#i/colors/search-params.js"
import { ColorSwatch } from "#i/colors/swatch.js"
import { BaseTextInput } from "#i/core/form-elements/base-text-input.js"
import { Input } from "#i/core/form-elements/input.js"
import {
  NoSuggestion,
  ResourceComboboxLayout,
  ResourceInputLayout,
  SuggestionItem,
  SuggestionList,
} from "#i/core/form-elements/resource-input.js"
import { Routes } from "#i/core/navigation.js"
import { Icon } from "#i/generated/icon.js"

import type { loader } from "./route.js"

type ColorValue = ColorAppearance & Pick<Color, "id" | "name">

type ColorInputProps = {
  name: string
  defaultValue?: null | ColorValue
  disabled?: boolean
  hasError?: boolean
}

export const ColorInput = forwardRef<
  React.ComponentRef<typeof InputTrigger>,
  ColorInputProps
>(function ColorInput(
  { name, defaultValue = null, disabled = false, hasError = false },
  ref,
) {
  const [isOpened, setIsOpened] = useState(false)
  const fetcher = useFetcher<loader>()

  // This effect does 2 things:
  // - Make sure we display suggestions without delay when the combobox is
  //   opened.
  // - Make sure we clear any search when the combobox is closed.
  const load = fetcher.load
  useEffect(() => {
    if (!isOpened) {
      load(Routes.resources.color.toString())
    }
  }, [load, isOpened])

  const [color, setColor] = useState(defaultValue)

  return (
    <>
      {
        // Conditionally rendering the hidden input allows us to make it
        // optional in the enclosing form.
        color != null ? (
          <input type="hidden" name={name} value={color.id} />
        ) : null
      }

      <ResourceInputLayout
        isOpened={isOpened}
        setIsOpened={setIsOpened}
        inputTrigger={(triggerElement) => (
          <InputTrigger
            ref={ref}
            color={color}
            disabled={disabled}
            hasError={hasError}
            setColor={setColor}
            triggerElement={triggerElement}
          />
        )}
        content={
          <Combobox
            color={color}
            colors={fetcher.data?.colors ?? []}
            onInputValueChange={(value) => {
              fetcher.load(
                createPath({
                  pathname: Routes.resources.color.toString(),
                  search: ColorSearchParams.format({ name: value }),
                }),
              )
            }}
            onSelectedItem={(color) => {
              setColor(color)
              setIsOpened(false)
            }}
            onClose={() => setIsOpened(false)}
          />
        }
      />
    </>
  )
})

const InputTrigger = forwardRef<
  React.ComponentRef<"button">,
  {
    disabled: boolean
    color: null | ColorValue
    setColor: React.Dispatch<null | ColorValue>
    hasError: boolean
    triggerElement: React.ElementType<React.ComponentPropsWithoutRef<"button">>
  }
>(function InputTrigger(
  { disabled, color, setColor, hasError, triggerElement: TriggerElement },
  ref,
) {
  const rightAdornments = [
    color != null ? (
      <BaseTextInput.ActionAdornment
        key="remove"
        onClick={() => setColor(null)}
      >
        <Icon href="icon-x-mark-solid" />
      </BaseTextInput.ActionAdornment>
    ) : null,
    <BaseTextInput.Adornment key="caret">
      <Icon href="icon-angle-down-solid" className="icon-4" />
    </BaseTextInput.Adornment>,
  ].filter(Boolean)

  return (
    <BaseTextInput.Root aria-disabled={disabled}>
      <BaseTextInput
        asChild
        variant="outlined"
        leftAdornmentCount={1}
        rightAdornmentCount={rightAdornments.length}
      >
        <TriggerElement
          ref={ref}
          type="button"
          disabled={disabled}
          data-invalid={toBooleanAttribute(hasError)}
        >
          {color?.name ?? (
            <BaseTextInput.Placeholder>
              Chercher une couleur
            </BaseTextInput.Placeholder>
          )}
        </TriggerElement>
      </BaseTextInput>

      <BaseTextInput.AdornmentContainer
        side="left"
        adornment={
          <BaseTextInput.Adornment>
            {color != null ? (
              <ColorSwatch color={color} />
            ) : (
              <Icon href="icon-palette-solid" />
            )}
          </BaseTextInput.Adornment>
        }
      />

      <BaseTextInput.AdornmentContainer
        side="right"
        adornment={rightAdornments}
      />
    </BaseTextInput.Root>
  )
})

function Combobox({
  color: selectedColor,
  colors,
  onInputValueChange,
  onSelectedItem,
  onClose,
}: {
  color: null | ColorValue
  colors: SerializeFrom<typeof loader>["colors"]
  onInputValueChange: React.Dispatch<string>
  onSelectedItem: React.Dispatch<null | ColorValue>
  onClose: () => void
}) {
  const combobox = useCombobox({
    isOpen: true,
    items: colors,
    itemToString: (color) => color?.name ?? "",
    onSelectedItemChange: ({ selectedItem = null }) => {
      onSelectedItem(selectedItem)
    },
    onInputValueChange: ({ inputValue = "" }) => {
      onInputValueChange(inputValue)
    },
    onIsOpenChange: ({ type }) => {
      if (type === useCombobox.stateChangeTypes.InputKeyDownEscape) {
        onClose()
      }
    },
  })

  return (
    <ResourceComboboxLayout
      label={
        <VisuallyHidden.Root {...combobox.getLabelProps()}>
          Rechercher une couleur
        </VisuallyHidden.Root>
      }
      input={(leftAdornment) => (
        <Input
          hideFocusRing
          type="search"
          variant="transparent"
          placeholder="Rechercher une couleur"
          leftAdornment={leftAdornment}
          rightAdornment={
            combobox.inputValue !== "" ? (
              <Input.ActionAdornment onClick={() => combobox.setInputValue("")}>
                <Icon href="icon-x-mark-solid" />
              </Input.ActionAdornment>
            ) : null
          }
          {...combobox.getInputProps()}
        />
      )}
      list={
        <SuggestionList
          {...combobox.getMenuProps()}
          className="md:max-h-75 md:overflow-y-auto"
        >
          {colors.map((color, index) => (
            <SuggestionItem
              // For some reason, if `key` is not passed before
              // `...combobox.getItemProps`, the app crash with:
              // > Unexpected Server Error
              // > Error: Element type is invalid: expected a string (for
              // > built-in components) or a class/function (for composite
              // > components) but got: undefined. You likely forgot to export
              // > your component from the file it's defined in, or you might
              // > have mixed up default and named imports.
              key={color.id}
              {...combobox.getItemProps({ item: color, index })}
              isValue={selectedColor?.id === color.id}
              leftAdornment={<ColorSwatch color={color} />}
              label={color.name}
            />
          ))}

          {colors.length === 0 ? (
            <NoSuggestion>Aucune couleur trouvée</NoSuggestion>
          ) : null}
        </SuggestionList>
      }
    />
  )
}
