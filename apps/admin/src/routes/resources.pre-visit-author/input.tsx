import type { User } from "@animeaux/prisma"
import * as VisuallyHidden from "@radix-ui/react-visually-hidden"
import type { SerializeFrom } from "@remix-run/node"
import { useFetcher } from "@remix-run/react"
import { useCombobox } from "downshift"
import { createPath } from "history"
import { useEffect, useState } from "react"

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
import type { loader } from "#i/routes/resources.pre-visit-author/route.js"
import { MAX_HIT_COUNT } from "#i/routes/resources.pre-visit-author/shared.js"
import { UserAvatar } from "#i/users/avatar.js"
import { UserSearchParams } from "#i/users/search-params.js"

type UserHit = SerializeFrom<typeof loader>["users"][number]

/**
 * A pre-visit is either made by a user of the app, or by someone external for
 * which we only know the name.
 */
type Author =
  | { type: "user"; id: User["id"]; displayName: string }
  | { type: "external"; displayName: string }

type Item =
  | { type: "user"; displayName: string; user: UserHit }
  | { type: "external"; displayName: string }

export function PreVisitAuthorInput({
  userIdKey,
  externalNameKey,
  defaultUser,
  defaultExternalName,
}: {
  userIdKey: string
  externalNameKey: string
  defaultUser?: null | Pick<User, "id" | "displayName">
  defaultExternalName?: null | string
}) {
  const [isOpened, setIsOpened] = useState(false)
  const fetcher = useFetcher<loader>()

  // This effect does 2 things:
  // - Make sure we display suggestions without delay when the combobox is
  //   opened.
  // - Make sure we clear any search when the combobox is closed.
  const load = fetcher.load
  useEffect(() => {
    if (!isOpened) {
      load(Routes.resources.preVisitAuthor.toString())
    }
  }, [load, isOpened])

  const [author, setAuthor] = useState<null | Author>(() => {
    if (defaultUser != null) {
      return { type: "user", ...defaultUser }
    }

    if (defaultExternalName != null) {
      return { type: "external", displayName: defaultExternalName }
    }

    return null
  })

  const rightAdornments = [
    author != null ? (
      <BaseTextInput.ActionAdornment
        key="remove"
        onClick={() => setAuthor(null)}
      >
        <Icon href="icon-x-mark-solid" />
      </BaseTextInput.ActionAdornment>
    ) : null,
    <BaseTextInput.Adornment key="caret">
      <Icon href="icon-angle-down-solid" className="icon-4" />
    </BaseTextInput.Adornment>,
  ].filter(Boolean)

  return (
    <>
      {author?.type === "user" ? (
        <input type="hidden" name={userIdKey} value={author.id} />
      ) : null}

      {author?.type === "external" ? (
        <input
          type="hidden"
          name={externalNameKey}
          value={author.displayName}
        />
      ) : null}

      <ResourceInputLayout
        isOpened={isOpened}
        setIsOpened={setIsOpened}
        inputTrigger={(TriggerElement) => (
          <BaseTextInput.Root>
            <BaseTextInput
              asChild
              variant="outlined"
              leftAdornmentCount={1}
              rightAdornmentCount={rightAdornments.length}
            >
              <TriggerElement type="button">
                {author?.displayName ?? (
                  <BaseTextInput.Placeholder>
                    Chercher une personne
                  </BaseTextInput.Placeholder>
                )}
              </TriggerElement>
            </BaseTextInput>

            <BaseTextInput.AdornmentContainer
              side="left"
              adornment={
                <BaseTextInput.Adornment>
                  <Icon href="icon-user-solid" />
                </BaseTextInput.Adornment>
              }
            />

            <BaseTextInput.AdornmentContainer
              side="right"
              adornment={rightAdornments}
            />
          </BaseTextInput.Root>
        )}
        content={
          <Combobox
            author={author}
            users={fetcher.data?.users ?? []}
            onInputValueChange={(value) => {
              fetcher.load(
                createPath({
                  pathname: Routes.resources.preVisitAuthor.toString(),
                  search: UserSearchParams.format({ displayName: value }),
                }),
              )
            }}
            onSelectedItem={(author) => {
              setAuthor(author)
              setIsOpened(false)
            }}
            onClose={() => setIsOpened(false)}
          />
        }
      />
    </>
  )
}

function Combobox({
  author,
  users,
  onInputValueChange,
  onSelectedItem,
  onClose,
}: {
  author: null | Author
  users: UserHit[]
  onInputValueChange: React.Dispatch<string>
  onSelectedItem: React.Dispatch<null | Author>
  onClose: () => void
}) {
  const [inputValue, setInputValue] = useState("")
  const cleanedSearch = inputValue.trim()

  function updateInputValue(inputValue: string) {
    setInputValue(inputValue)
    onInputValueChange(inputValue)
  }

  const items = users.map<Item>((user) => ({
    type: "user",
    displayName: user.displayName,
    user,
  }))

  if (cleanedSearch !== "") {
    // Replace the last item by the additional one so we always have at most
    // MAX_HIT_COUNT items.
    if (items.length === MAX_HIT_COUNT) {
      items.splice(-1)
    }

    items.push({ type: "external", displayName: cleanedSearch })
  }

  const combobox = useCombobox({
    isOpen: true,
    inputValue,
    items,
    itemToString: (item) => item?.displayName ?? "",
    onSelectedItemChange: ({ selectedItem }) => {
      switch (selectedItem?.type) {
        case "user": {
          return onSelectedItem({
            type: "user",
            id: selectedItem.user.id,
            displayName: selectedItem.displayName,
          })
        }

        case "external": {
          return onSelectedItem({
            type: "external",
            displayName: selectedItem.displayName,
          })
        }

        default: {
          return onSelectedItem(null)
        }
      }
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
          Rechercher un utilisateur ou entrer un nom
        </VisuallyHidden.Root>
      }
      input={(leftAdornment) => (
        <Input
          hideFocusRing
          type="search"
          variant="transparent"
          placeholder="Rechercher ou entrer un nom"
          leftAdornment={leftAdornment}
          rightAdornment={
            combobox.inputValue !== "" ? (
              <Input.ActionAdornment onClick={() => updateInputValue("")}>
                <Icon href="icon-x-mark-solid" />
              </Input.ActionAdornment>
            ) : null
          }
          {...combobox.getInputProps({
            // Don't use `onInputValueChange` from `useCombobox`:
            // - Updating the state from it loses characters when typing fast.
            // - It is not called when the state is already updated.
            onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
              updateInputValue(event.currentTarget.value),
          })}
        />
      )}
      list={
        <SuggestionList {...combobox.getMenuProps()}>
          {items.map((item, index) => (
            <SuggestionItem
              // `key` must be passed before `...combobox.getItemProps`.
              // See: apps/admin/src/routes/resources.manager/input.tsx
              key={item.type === "user" ? item.user.id : item.type}
              {...combobox.getItemProps({ item, index })}
              isValue={
                item.type === "user" &&
                author?.type === "user" &&
                author.id === item.user.id
              }
              isAdditional={item.type === "external"}
              leftAdornment={
                item.type === "user" ? (
                  <UserAvatar user={item.user} size="sm" />
                ) : null
              }
              label={
                item.type === "external"
                  ? `Personne externe : ${item.displayName}`
                  : item.displayName
              }
            />
          ))}

          {items.length === 0 ? (
            <NoSuggestion>Aucun utilisateur trouvé</NoSuggestion>
          ) : null}
        </SuggestionList>
      }
    />
  )
}
