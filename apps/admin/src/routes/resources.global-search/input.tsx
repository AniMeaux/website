import { cn } from "@animeaux/core"
import type { User } from "@animeaux/prisma"
import * as Dialog from "@radix-ui/react-dialog"
import * as VisuallyHidden from "@radix-ui/react-visually-hidden"
import type { SerializeFrom } from "@remix-run/node"
import type { FetcherWithComponents } from "@remix-run/react"
import { useFetcher, useNavigation } from "@remix-run/react"
import type { UseComboboxState, UseComboboxStateChangeOptions } from "downshift"
import { useCombobox } from "downshift"
import { createPath } from "history"
import { useEffect, useState } from "react"

import { AnimalSuggestionItem } from "#i/animals/item.js"
import { getAnimalDisplayName } from "#i/animals/profile/name.js"
import {
  AnimalSearchParams,
  AnimalTab,
  AnimalTabSearchParams,
} from "#i/animals/search-params.js"
import { BaseTextInput } from "#i/core/form-elements/base-text-input.js"
import { Input } from "#i/core/form-elements/input.js"
import {
  SuggestionItem,
  SuggestionList,
} from "#i/core/form-elements/resource-input.js"
import { useRouteHandles } from "#i/core/handles.js"
import { Routes, useNavigate } from "#i/core/navigation.js"
import { Overlay } from "#i/core/popovers/overlay.js"
import { FosterFamilySuggestionItem } from "#i/foster-families/item.js"
import {
  FosterFamilySearchParams,
  FosterFamilyVisibility,
} from "#i/foster-families/search-params.js"
import { Icon } from "#i/generated/icon.js"
import { ExhibitorSearchParams } from "#i/show/exhibitors/search-params.js"

import { Entity } from "./entity.js"
import { ItemExhibitor } from "./item-exhibitor.js"
import type { loader } from "./route.js"
import { GlobalSearchParams } from "./search-params.js"

export function GlobalSearch({
  currentUser,
}: {
  currentUser: Pick<User, "groups">
}) {
  const [isOpened, setIsOpened] = useState(false)

  const possibleEntities = Entity.getPossibleValuesForCurrentUser(currentUser)

  const suggestedEntity = useRouteHandles()
    .map((handle) => handle.globalSearchEntity)
    .find(Boolean)

  const defaultSelectedEntity =
    // Ensure `suggestedEntity` is possible
    possibleEntities.find((entity) => entity === suggestedEntity) ??
    possibleEntities[0]

  const [entity, setEntity] = useState(defaultSelectedEntity)

  // Reset to the default selected entity when the combobox is closed.
  useEffect(() => {
    if (defaultSelectedEntity != null && !isOpened) {
      setEntity(defaultSelectedEntity)
    }
  }, [defaultSelectedEntity, isOpened])

  const navigate = useNavigate()
  const navigation = useNavigation()
  const isNavigating =
    navigation.state === "loading" && navigation.formData == null

  // We don't close the search (change state) at the same time as we navigate
  // (also change state) to ensure the states change in order.
  useEffect(() => {
    if (isOpened && isNavigating) {
      setIsOpened(false)
    }
  }, [isNavigating, isOpened])

  useEffect(() => {
    if (!isOpened) {
      function handleKeyDown(event: KeyboardEvent) {
        if (
          !event.defaultPrevented &&
          !["input", "textarea"].includes(
            (event.target as HTMLElement).tagName.toLowerCase(),
          ) &&
          event.key === "/"
        ) {
          event.preventDefault()
          setIsOpened(true)
        }
      }

      document.addEventListener("keydown", handleKeyDown)
      return () => document.removeEventListener("keydown", handleKeyDown)
    }

    return undefined
  }, [isOpened])

  const fetcher = useFetcher<loader>()

  // Make sure we clear any search when the combobox is closed.
  // We can't load during a navigation or it will cancel the navigation.
  const load = fetcher.load
  useEffect(() => {
    if (!isOpened && !isNavigating) {
      load(
        createPath({
          pathname: Routes.resources.globalSearch.toString(),
          search: GlobalSearchParams.format({ entity }),
        }),
      )
    }
  }, [load, isOpened, isNavigating, entity])

  return (
    <Dialog.Root
      open={isOpened}
      onOpenChange={(isOpened) => {
        // Only open the search if we have a type.
        setIsOpened(isOpened && entity != null)
      }}
    >
      <BaseTextInput.Root>
        <BaseTextInput
          asChild
          leftAdornmentCount={1}
          rightAdornmentCount={0}
          variant="search"
        >
          <Dialog.Trigger>
            <span className="text-texte-secondaire">
              Recherche globale{" "}
              <span className="hidden md:inline">(appuyer sur ”/”)</span>
            </span>
          </Dialog.Trigger>
        </BaseTextInput>

        <BaseTextInput.AdornmentContainer
          side="left"
          adornment={
            <BaseTextInput.Adornment>
              <Icon href="icon-magnifying-glass-solid" className="icon-4" />
            </BaseTextInput.Adornment>
          }
        />
      </BaseTextInput.Root>

      <Dialog.Portal>
        <Dialog.Overlay asChild>
          <Overlay className="opacity-0 md:opacity-100" />
        </Dialog.Overlay>

        <Dialog.Content className="fixed inset-0 z-30 flex flex-col overflow-y-auto bg-charte-creme out-opacity-0 md:top-[10vh] md:right-auto md:bottom-auto md:left-1/2 md:w-137.5 md:-translate-x-1/2 md:rounded-3 md:bg-fond-blanc md:shadow-popover-md md:data-opened:animate-enter md:data-closed:animate-exit">
          {entity != null ? (
            <Combobox
              entity={entity}
              setEntity={setEntity}
              possibleEntities={possibleEntities}
              fetcher={fetcher}
              onClose={() => setIsOpened(false)}
              onSelectedItemChange={(item) => {
                switch (entity) {
                  case Entity.Enum.ANIMAL: {
                    return navigate(Routes.animals.id(item.id).toString())
                  }

                  case Entity.Enum.EXHIBITOR: {
                    return navigate(
                      Routes.show.exhibitors.id(item.id).toString(),
                    )
                  }

                  case Entity.Enum.FOSTER_FAMILY: {
                    return navigate(
                      Routes.fosterFamilies.id(item.id).toString(),
                    )
                  }

                  default: {
                    return entity satisfies never
                  }
                }
              }}
              onSelectSearch={(search) => {
                switch (entity) {
                  case Entity.Enum.ANIMAL: {
                    return navigate(
                      createPath({
                        pathname: Routes.animals.toString(),
                        search: AnimalTabSearchParams.set(
                          AnimalSearchParams.create({ nameOrAlias: search }),
                          { tab: AnimalTab.ALL },
                        ).toString(),
                      }),
                    )
                  }

                  case Entity.Enum.EXHIBITOR: {
                    return navigate(
                      createPath({
                        pathname: Routes.show.exhibitors.toString(),
                        search: ExhibitorSearchParams.io.format({
                          name: search,
                        }),
                      }),
                    )
                  }

                  case Entity.Enum.FOSTER_FAMILY: {
                    return navigate(
                      createPath({
                        pathname: Routes.fosterFamilies.toString(),
                        search: FosterFamilySearchParams.format({
                          archived: FosterFamilyVisibility.ALL,
                          banned: FosterFamilyVisibility.ALL,
                          displayName: search,
                        }),
                      }),
                    )
                  }

                  default: {
                    return entity satisfies never
                  }
                }
              }}
            />
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function stateReducer<TItem>(
  state: UseComboboxState<TItem>,
  actionAndChanges: UseComboboxStateChangeOptions<TItem>,
): Partial<UseComboboxState<TItem>> {
  // Don't select highlighted item on tab.
  if (
    actionAndChanges.type === useCombobox.stateChangeTypes.InputBlur &&
    actionAndChanges.selectItem
  ) {
    return state
  }

  return actionAndChanges.changes
}

function Combobox({
  entity,
  setEntity,
  possibleEntities,
  fetcher,
  onSelectedItemChange,
  onSelectSearch,
  onClose,
}: {
  entity: Entity.Enum
  setEntity: React.Dispatch<Entity.Enum>
  fetcher: FetcherWithComponents<SerializeFrom<typeof loader>>
  possibleEntities: Entity.Enum[]
  onSelectedItemChange: React.Dispatch<
    SerializeFrom<typeof loader>["items"][number]
  >
  onSelectSearch: React.Dispatch<string>
  onClose: () => void
}) {
  const [inputValue, setInputValue] = useState("")
  const cleanedInputValue = inputValue.trim()
  const items = fetcher.data?.items ?? []

  let visibleItems: (
    | "search-item"
    | SerializeFrom<typeof loader>["items"][number]
  )[] = items

  if (cleanedInputValue !== "") {
    visibleItems = ["search-item", ...items]
  }

  const combobox = useCombobox({
    isOpen: true,
    inputValue,
    items: visibleItems,
    stateReducer,
    itemToString: (item) => {
      if (item === null) {
        return ""
      }

      if (item === "search-item") {
        return item
      }

      switch (item.type) {
        case Entity.Enum.ANIMAL: {
          return getAnimalDisplayName(item)
        }

        case Entity.Enum.EXHIBITOR: {
          return item.name
        }

        case Entity.Enum.FOSTER_FAMILY: {
          return item.displayName
        }

        default: {
          return item satisfies never
        }
      }
    },
    onSelectedItemChange: ({ selectedItem = null }) => {
      if (selectedItem != null) {
        if (selectedItem === "search-item") {
          onSelectSearch(cleanedInputValue)
        } else {
          onSelectedItemChange(selectedItem)
        }
      }
    },
    onIsOpenChange: ({ type }) => {
      if (type === useCombobox.stateChangeTypes.InputKeyDownEscape) {
        onClose()
      }
    },
    onInputValueChange: ({ inputValue = "" }) => {
      setInputValue(inputValue)
    },
    onStateChange: ({ type, selectedItem }) => {
      if (
        type === useCombobox.stateChangeTypes.InputKeyDownEnter &&
        cleanedInputValue !== "" &&
        selectedItem == null
      ) {
        onSelectSearch(cleanedInputValue)
      }
    },
  })

  return (
    <fetcher.Form
      method="GET"
      action={Routes.resources.globalSearch.toString()}
      className="flex flex-col gap-2 md:gap-0"
      onChange={(event) => fetcher.submit(event.currentTarget)}
    >
      <VisuallyHidden.Root>
        <Dialog.Title {...combobox.getLabelProps()}>
          Recherche globale
        </Dialog.Title>
      </VisuallyHidden.Root>

      <header className="sticky top-0 z-20 flex flex-none flex-col bg-fond-blanc md:pb-1">
        <div className="flex flex-col pt-safe-1 px-safe-4 pb-1 md:px-3 md:pt-2">
          <Input
            {...combobox.getInputProps()}
            hideFocusRing
            name={GlobalSearchParams.keys.text}
            type="search"
            variant="transparent"
            placeholder="Recherche globale"
            leftAdornment={
              <>
                <span className="flex md:hidden">
                  <Dialog.Close asChild>
                    <Input.ActionAdornment>
                      <Icon href="icon-angle-left-solid" />
                    </Input.ActionAdornment>
                  </Dialog.Close>
                </span>

                <span className="hidden md:flex">
                  <Input.Adornment>
                    <Icon href="icon-magnifying-glass-solid" />
                  </Input.Adornment>
                </span>
              </>
            }
            rightAdornment={
              inputValue !== "" ? (
                <Input.ActionAdornment onClick={() => setInputValue("")}>
                  <Icon href="icon-x-mark-solid" />
                </Input.ActionAdornment>
              ) : null
            }
          />
        </div>

        <EntityInput
          entity={entity}
          setEntity={setEntity}
          possibleEntities={possibleEntities}
        />
      </header>

      <section
        className={cn("flex flex-col bg-fond-blanc", {
          "px-4 py-5 md:border-t md:border-bordure-ligne md:p-3":
            visibleItems.length > 0,
        })}
      >
        <SuggestionList {...combobox.getMenuProps()}>
          {visibleItems.map((item, index) => {
            if (item === "search-item") {
              return (
                <SuggestionItem
                  key="search-item"
                  {...combobox.getItemProps({ item, index })}
                  leftAdornment={<Icon href="icon-magnifying-glass-solid" />}
                  label={`Rechercher : ${cleanedInputValue}`}
                />
              )
            }

            switch (item.type) {
              case Entity.Enum.ANIMAL: {
                return (
                  <AnimalSuggestionItem
                    key={item.id}
                    {...combobox.getItemProps({ item, index })}
                    animal={item}
                  />
                )
              }

              case Entity.Enum.EXHIBITOR: {
                return (
                  <ItemExhibitor
                    key={item.id}
                    {...combobox.getItemProps({ item, index })}
                    exhibitor={item}
                  />
                )
              }

              case Entity.Enum.FOSTER_FAMILY: {
                return (
                  <FosterFamilySuggestionItem
                    key={item.id}
                    {...combobox.getItemProps({ item, index })}
                    fosterFamily={item}
                  />
                )
              }

              default: {
                return item satisfies never
              }
            }
          })}
        </SuggestionList>
      </section>
    </fetcher.Form>
  )
}

function EntityInput({
  entity,
  setEntity,
  possibleEntities,
}: {
  entity: Entity.Enum
  setEntity: React.Dispatch<Entity.Enum>
  possibleEntities: Entity.Enum[]
}) {
  if (possibleEntities.length < 2) {
    return null
  }

  return (
    <Tabs className="py-1">
      {possibleEntities.map((possibleEntity) => (
        <span
          key={possibleEntity}
          className="flex flex-col first:pl-safe-4 last:pr-safe-4 md:first:pl-3 md:last:pr-3"
        >
          <Tab>
            <TabInput
              type="radio"
              name={GlobalSearchParams.keys.entity}
              value={possibleEntity}
              checked={possibleEntity === entity}
              onChange={() => setEntity(possibleEntity)}
            />

            <TabLabel>{Entity.translations[possibleEntity]}</TabLabel>
          </Tab>
        </span>
      ))}
    </Tabs>
  )
}

function Tabs({
  children,
  className,
}: {
  children?: React.ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        className,
        "scrollbars-none grid grid-flow-col justify-start gap-1 overflow-auto",
      )}
    >
      {children}
    </div>
  )
}

function Tab({ children }: { children?: React.ReactNode }) {
  return (
    <label className="group/tab relative z-0 flex cursor-pointer rounded-2 focus-within:z-10">
      {children}
    </label>
  )
}

function TabInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className="peer absolute top-0 left-0 -z-10 size-full cursor-pointer appearance-none rounded-2 transition-colors ease-in-out focus-ring-spaced group-hover/tab:bg-charte-creme checked:bg-doux-bleu group-hover/tab:checked:bg-doux-bleu focus-visible:focus-ring"
    />
  )
}

function TabLabel({ children }: { children?: React.ReactNode }) {
  return (
    <span className="px-3 py-1 text-body-emphasis text-texte-secondaire peer-checked:text-texte-lien">
      {children}
    </span>
  )
}
