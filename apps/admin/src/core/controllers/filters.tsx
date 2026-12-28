import { cn, joinReactNodes } from "@animeaux/core"
import { Form, useSubmit } from "@remix-run/react"
import {
  Children,
  createContext,
  useContext,
  useId,
  useMemo,
  useState,
} from "react"

import { Chip } from "#i/core/data-display/chip.js"
import { Form as FormElement } from "#i/core/form-elements/form.js"
import { Select } from "#i/core/form-elements/select.js"
import { Separator } from "#i/core/layout/separator.js"
import { Icon } from "#i/generated/icon.js"

export function Filters({ children }: { children?: React.ReactNode }) {
  const submit = useSubmit()

  return (
    <Form
      replace
      method="GET"
      onChange={(event) => submit(event.currentTarget, { replace: true })}
      className="flex flex-col gap-5"
    >
      {children}
    </Form>
  )
}

Filters.Actions = function FiltersActions({
  children,
}: {
  children?: React.ReactNode
}) {
  return <div className="flex flex-col gap-2">{children}</div>
}

Filters.Sort = function FiltersSort({
  name,
  value,
  children,
}: {
  name: string
  value: string
  children?: React.ReactNode
}) {
  const id = useId()

  return (
    <FormElement.Field>
      <FormElement.Label htmlFor={id}>Trier par</FormElement.Label>

      <Select
        id={id}
        name={name}
        value={value}
        // The change is handled by the enclosing form.
        onChange={() => {}}
      >
        {children}
      </Select>
    </FormElement.Field>
  )
}

type FiltersContentContextValue = {
  openedFilter: string | null
  setOpenedFilter: React.Dispatch<React.SetStateAction<string | null>>
}

const FiltersContentContext = createContext<FiltersContentContextValue>({
  openedFilter: null,
  setOpenedFilter: () => {},
})

Filters.Content = function FiltersContent({
  children,
}: {
  children?: React.ReactNode
}) {
  const [openedFilter, setOpenedFilter] = useState<string | null>(null)
  const childrenArray = Children.toArray(children)

  return (
    <FiltersContentContext.Provider
      value={useMemo<FiltersContentContextValue>(
        () => ({ openedFilter, setOpenedFilter }),
        [openedFilter, setOpenedFilter],
      )}
    >
      <div className="flex flex-col gap-1">
        {joinReactNodes(childrenArray, <Separator />)}
      </div>
    </FiltersContentContext.Provider>
  )
}

Filters.Filter = function Filter({
  value,
  label,
  count = 0,
  children,
  hiddenContent,
}: {
  value: string
  label: React.ReactNode
  count?: number
  children?: React.ReactNode
  hiddenContent?: React.ReactNode
}) {
  const { openedFilter, setOpenedFilter } = useContext(FiltersContentContext)
  const isOpened = openedFilter === value

  return (
    <div className="flex flex-col">
      <button
        type="button"
        id={`filter-${value}-trigger`}
        aria-controls={`filter-${value}-content`}
        data-state={isOpened ? "open" : "closed"}
        onClick={() =>
          setOpenedFilter((openedFilter) =>
            openedFilter === value ? null : value,
          )
        }
        className="group/filter grid w-full grid-flow-col grid-cols-1 items-start rounded-2 text-left focus-ring-spaced focus:z-10 focus-visible:focus-ring"
      >
        <span
          className={cn(
            "py-2 text-body-emphasis transition-colors ease-in-out",
            {
              "text-texte-secondaire group-hover/filter:text-inherit":
                !isOpened && count === 0,
            },
          )}
        >
          {label}
        </span>

        {count > 0 ? (
          <span className="flex h-10 items-center">
            <Chip variant="secondary" color="black">
              {count}
            </Chip>
          </span>
        ) : null}

        <span
          className={cn(
            "flex size-10 items-center justify-center transition-[color,rotate] ease-in-out",
            isOpened
              ? "-rotate-90 text-texte-secondaire"
              : "text-texte-secondaire group-hover/filter:text-texte-secondaire",
          )}
        >
          <Icon href="icon-angle-right-solid" />
        </span>
      </button>

      {!isOpened ? <div aria-hidden>{hiddenContent}</div> : null}

      <div
        aria-controls={`filter-${value}-content`}
        role="region"
        aria-labelledby={`filter-${value}-trigger`}
        data-state={isOpened ? "open" : "closed"}
        className={cn("flex flex-col", { "pb-2": isOpened })}
      >
        {isOpened ? children : null}
      </div>
    </div>
  )
}
