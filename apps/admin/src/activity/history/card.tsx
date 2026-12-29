import type { SerializeFrom } from "@remix-run/node"
import { Form, useSearchParams, useSubmit } from "@remix-run/react"
import { DateTime } from "luxon"
import { useId } from "react"

import { ActivityAction } from "#i/activity/action.js"
import { ActivityActorType } from "#i/activity/actor-type.js"
import type { getHistory } from "#i/activity/history/db.server.js"
import {
  HISTORY_TAB,
  HISTORY_TAB_KEY,
  HistorySearchParams,
} from "#i/activity/history/search-params.js"
import {
  HISTORY_SECTION_TRANSLATION,
  HISTORY_SECTIONS,
} from "#i/activity/history/section.js"
import type { ActivityResource } from "#i/activity/resource.js"
import { Paginator } from "#i/core/controllers/paginator.js"
import { SearchEmpty } from "#i/core/data-display/search-empty.js"
import { Form as FormElement } from "#i/core/form-elements/form.js"
import { Select } from "#i/core/form-elements/select.js"
import { Card } from "#i/core/layout/card.js"
import { Icon } from "#i/generated/icon.js"
import { UserAvatar } from "#i/users/avatar.js"

type History = SerializeFrom<Awaited<ReturnType<typeof getHistory>>>
type Entry = History["entries"][number]

export function HistoryCard({
  history,
  resource,
}: {
  history: History
  resource: ActivityResource.Enum
}) {
  const [searchParams] = useSearchParams()
  const { section } = HistorySearchParams.parse(searchParams)

  return (
    <Card>
      <Card.Header>
        <Card.Title>Historique</Card.Title>
      </Card.Header>

      <Card.Content>
        <SectionFilter resource={resource} />

        {history.entries.length > 0 ? (
          <ul className="flex flex-col">
            {history.entries.map((entry) => (
              <EntryItem key={entry.id} entry={entry} />
            ))}
          </ul>
        ) : (
          <SearchEmpty
            isFiltered={section != null || history.totalCount > 0}
            clearSearch={new URLSearchParams({
              [HISTORY_TAB_KEY]: HISTORY_TAB,
            }).toString()}
            title="Aucune modification trouvée"
            message="Les modifications de cette fiche s’afficheront ici."
          />
        )}
      </Card.Content>

      {history.pageCount > 1 ? (
        <Card.Footer>
          <Paginator pageCount={history.pageCount} />
        </Card.Footer>
      ) : null}
    </Card>
  )
}

function SectionFilter({ resource }: { resource: ActivityResource.Enum }) {
  const submit = useSubmit()
  const [searchParams] = useSearchParams()
  const { section } = HistorySearchParams.parse(searchParams)
  const id = useId()

  return (
    <Form
      replace
      method="GET"
      onChange={(event) => submit(event.currentTarget, { replace: true })}
      className="md:max-w-75"
    >
      <input type="hidden" name={HISTORY_TAB_KEY} value={HISTORY_TAB} />

      <FormElement.Field>
        <FormElement.Label htmlFor={id}>Afficher</FormElement.Label>

        <Select
          id={id}
          name={HistorySearchParams.keys.section}
          value={section ?? ""}
          // The change is handled by the enclosing form.
          onChange={() => {}}
        >
          <option value="">Toutes les modifications</option>

          {HISTORY_SECTIONS[resource].map((section) => (
            <option key={section} value={section}>
              {HISTORY_SECTION_TRANSLATION[section]}
            </option>
          ))}
        </Select>
      </FormElement.Field>
    </Form>
  )
}

function EntryItem({ entry }: { entry: Entry }) {
  return (
    <li className="flex flex-col gap-2 border-t border-bordure-ligne py-3 first:border-t-0">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <Actor entry={entry} />

        <span className="text-texte-secondaire">
          {DateTime.fromISO(entry.createdAt).toLocaleString(
            DateTime.DATETIME_MED,
          )}
        </span>
      </div>

      {entry.action === ActivityAction.Enum.UPDATE ? (
        <ul className="flex flex-col gap-2">
          {entry.changes.map((change) => (
            <li key={change.label} className="flex flex-col">
              <span className="text-caption-default text-texte-secondaire">
                {change.label}
              </span>

              <div className="grid grid-cols-[minmax(0px,1fr)_auto_minmax(0px,1fr)] items-start gap-2">
                <Value label="Avant" value={change.before} />

                <Icon
                  href="icon-angle-right-solid"
                  className="mt-0.5 icon-4 text-texte-secondaire"
                />

                <Value label="Après" value={change.after} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <span>{ActivityAction.translations[entry.action]} de la fiche</span>
      )}
    </li>
  )
}

function Actor({ entry }: { entry: Entry }) {
  if (entry.user != null) {
    return (
      <span className="flex items-center gap-2 text-body-emphasis">
        <UserAvatar size="sm" user={entry.user} />
        {entry.user.displayName}
      </span>
    )
  }

  return (
    <span className="text-body-emphasis">
      {entry.actorType === ActivityActorType.Enum.CRON
        ? "Mise à jour automatique"
        : "Utilisateur supprimé"}
    </span>
  )
}

function Value({ label, value }: { label: string; value: null | string }) {
  return (
    <span className="wrap-break-word whitespace-pre-line">
      <span className="sr-only">{label} : </span>
      {value ?? <span className="text-texte-secondaire">Non renseigné</span>}
    </span>
  )
}
