import { cn } from "@animeaux/core"
import { Form, useSubmit } from "@remix-run/react"
import { createContext, useContext, useId, useMemo, useState } from "react"

import { Chip } from "#i/core/data-display/chip.js"
import { Form as FormElement } from "#i/core/form-elements/form.js"
import { Select } from "#i/core/form-elements/select.js"
import { Icon } from "#i/generated/icon.js"

export function Filters({ children }: { children?: React.ReactNode }) {
  const submit = useSubmit()

  return (
    <Form
      replace
      method="GET"
      onChange={(event) => submit(event.currentTarget, { replace: true })}
      className="flex flex-col gap-3"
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
  defaultOpenedFilter = null,
  children,
}: {
  defaultOpenedFilter?: string | null
  children?: React.ReactNode
}) {
  const [openedFilter, setOpenedFilter] = useState(defaultOpenedFilter)

  return (
    <FiltersContentContext.Provider
      value={useMemo<FiltersContentContextValue>(
        () => ({ openedFilter, setOpenedFilter }),
        [openedFilter, setOpenedFilter],
      )}
    >
      <div className="flex flex-col">{children}</div>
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
    <div className="flex flex-col border-t border-bordure-ligne">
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
        className="flex min-h-12 w-full items-center gap-2 rounded-2 text-left focus-ring-spaced focus:z-10 focus-visible:focus-ring"
      >
        <span className="flex-1 text-body-emphasis">{label}</span>

        {count > 0 ? (
          <Chip variant="secondary" color="black">
            {count}
          </Chip>
        ) : null}

        <Icon
          href="icon-angle-down-solid"
          className={cn("icon-4 transition-[rotate] ease-in-out", {
            "rotate-180": isOpened,
          })}
        />
      </button>

      {!isOpened ? <div aria-hidden>{hiddenContent}</div> : null}

      <div
        aria-controls={`filter-${value}-content`}
        role="region"
        aria-labelledby={`filter-${value}-trigger`}
        data-state={isOpened ? "open" : "closed"}
        className={cn("flex flex-col", { "pb-3": isOpened })}
      >
        {isOpened ? children : null}
      </div>
    </div>
  )
}
