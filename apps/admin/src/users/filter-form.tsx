import { useOptimisticSearchParams } from "@animeaux/search-params-io"
import { useId } from "react"

import { Action } from "#i/core/actions.js"
import { BaseLink } from "#i/core/base-link.js"
import { Filters } from "#i/core/controllers/filters.js"
import { toIsoDateValue } from "#i/core/dates.js"
import { Checkbox } from "#i/core/form-elements/checkbox.js"
import { ControlledInput } from "#i/core/form-elements/controlled-input.js"
import { Form } from "#i/core/form-elements/form.js"
import {
  ToggleInput,
  ToggleInputList,
} from "#i/core/form-elements/toggle-input.js"
import { Icon } from "#i/generated/icon.js"
import {
  GROUP_ICON,
  GROUP_TRANSLATION,
  SORTED_GROUPS,
} from "#i/users/groups.js"
import {
  UserSearchParams,
  UserSort,
  UserTabSearchParams,
} from "#i/users/search-params.js"

export function UserFilterForm() {
  const id = useId()
  const [searchParams, setSearchParams] = useOptimisticSearchParams()
  const userSearchParams = UserSearchParams.parse(searchParams)
  const { tab } = UserTabSearchParams.parse(searchParams)

  function clear(key: "displayName" | "lastActivityEnd" | "lastActivityStart") {
    setSearchParams((searchParams) =>
      UserSearchParams.set(searchParams, (userSearchParams) => ({
        ...userSearchParams,
        [key]: undefined,
      })),
    )
  }

  return (
    <Filters>
      <input type="hidden" name={UserTabSearchParams.keys.tab} value={tab} />

      <Filters.Actions>
        <Action asChild variant="secondary">
          <BaseLink
            replace
            to={{ search: UserTabSearchParams.format({ tab }) }}
          >
            Tout effacer
          </BaseLink>
        </Action>
      </Filters.Actions>

      <Form.Field>
        <Form.Label htmlFor={`${id}-displayName`}>Chercher</Form.Label>

        <ControlledInput
          id={`${id}-displayName`}
          name={UserSearchParams.keys.displayName}
          value={userSearchParams.displayName ?? ""}
          placeholder="Nom ou mail"
          rightAdornment={
            userSearchParams.displayName != null ? (
              <ClearAdornment onClick={() => clear("displayName")} />
            ) : null
          }
        />
      </Form.Field>

      <Filters.Sort
        name={UserSearchParams.keys.sort}
        value={userSearchParams.sort}
      >
        <option value={UserSort.NAME}>Alphabétique</option>

        <option value={UserSort.LAST_ACTIVITY}>Dernière activité</option>
      </Filters.Sort>

      <Form.Field role="group" aria-labelledby={`${id}-groups`}>
        <Form.Label id={`${id}-groups`}>Groupes</Form.Label>

        <ToggleInputList>
          {SORTED_GROUPS.map((group) => (
            <ToggleInput
              key={group}
              type="checkbox"
              label={GROUP_TRANSLATION[group]}
              name={UserSearchParams.keys.groups}
              value={group}
              icon={<Icon href={GROUP_ICON[group]} />}
              checked={userSearchParams.groups.has(group)}
              onChange={() => {}}
            />
          ))}
        </ToggleInputList>
      </Form.Field>

      <Checkbox
        label="Aucune activité"
        name={UserSearchParams.keys.noActivity}
        checked={userSearchParams.noActivity}
        onChange={() => {}}
      />

      <Form.Field>
        <Form.Label htmlFor={`${id}-lastActivityStart`}>Actif du</Form.Label>

        <ControlledInput
          type="date"
          id={`${id}-lastActivityStart`}
          name={UserSearchParams.keys.lastActivityStart}
          value={toIsoDateValue(userSearchParams.lastActivityStart)}
          rightAdornment={
            userSearchParams.lastActivityStart != null ? (
              <ClearAdornment onClick={() => clear("lastActivityStart")} />
            ) : null
          }
        />
      </Form.Field>

      <Form.Field>
        <Form.Label htmlFor={`${id}-lastActivityEnd`}>Au</Form.Label>

        <ControlledInput
          type="date"
          id={`${id}-lastActivityEnd`}
          name={UserSearchParams.keys.lastActivityEnd}
          value={toIsoDateValue(userSearchParams.lastActivityEnd)}
          rightAdornment={
            userSearchParams.lastActivityEnd != null ? (
              <ClearAdornment onClick={() => clear("lastActivityEnd")} />
            ) : null
          }
        />
      </Form.Field>
    </Filters>
  )
}

function ClearAdornment({ onClick }: { onClick: () => void }) {
  return (
    <ControlledInput.ActionAdornment onClick={onClick}>
      <Icon href="icon-x-mark-solid" />
    </ControlledInput.ActionAdornment>
  )
}
