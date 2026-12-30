import type { SerializeFrom } from "@remix-run/node"
import { useFetcher, useLoaderData } from "@remix-run/react"
import { useEffect, useId, useState } from "react"

import { Action } from "#i/core/actions.js"
import { SimpleEmpty } from "#i/core/data-display/empty.js"
import { toIsoDateValue } from "#i/core/dates.js"
import { Form } from "#i/core/form-elements/form.js"
import { Input } from "#i/core/form-elements/input.js"
import { RequiredStar } from "#i/core/form-elements/required-star.js"
import { Card } from "#i/core/layout/card.js"
import { Dialog } from "#i/core/popovers/dialog.js"
import { MoreMenu } from "#i/core/popovers/more-menu.js"
import { formatAbsence } from "#i/foster-families/absences/absence.js"
import type { AbsenceErrors } from "#i/foster-families/absences/form-data.js"
import { AbsenceFormData } from "#i/foster-families/absences/form-data.js"

import type { action } from "./action.server.js"
import { ActionFormData } from "./action-form-data.js"
import type { loader } from "./loader.server.js"

type Absence = SerializeFrom<typeof loader>["fosterFamily"]["absences"][number]

export function AbsencesCard() {
  const { fosterFamily } = useLoaderData<typeof loader>()
  const { absences } = fosterFamily

  return (
    <Card className="w-full md:max-w-150">
      <Card.Header>
        <Card.Title>Absences prévues</Card.Title>

        <AddAction />
      </Card.Header>

      <Card.Content>
        {absences.length === 0 ? (
          <SimpleEmpty
            isCompact
            titleElementType="h3"
            title="Aucune absence prévue"
            message="Pendant une absence, la famille d’accueil apparaît indisponible."
          />
        ) : (
          <ul className="flex flex-col">
            {absences.map((absence) => (
              <AbsenceItem key={absence.id} absence={absence} />
            ))}
          </ul>
        )}
      </Card.Content>
    </Card>
  )
}

function AbsenceItem({ absence }: { absence: Absence }) {
  const [isEditing, setIsEditing] = useState(false)
  const label = formatAbsence(absence)

  return (
    <li className="flex min-h-13 items-center gap-2 border-t border-bordure-ligne py-1 first:border-t-0">
      <p className="min-w-0 flex-1 first-letter:uppercase">{label}</p>

      <MoreMenu variant="ghost" label={`Actions pour l’absence ${label}`}>
        <MoreMenu.ActionItem
          icon="icon-pen-solid"
          onSelect={() => setIsEditing(true)}
        >
          Modifier
        </MoreMenu.ActionItem>

        <MoreMenu.DeleteItem>
          <DeleteDialogContent absence={absence} />
        </MoreMenu.DeleteItem>
      </MoreMenu>

      <Dialog open={isEditing} onOpenChange={setIsEditing}>
        <Dialog.Content variant="info">
          <AbsenceForm absence={absence} onDone={() => setIsEditing(false)} />
        </Dialog.Content>
      </Dialog>
    </li>
  )
}

function AddAction() {
  const [isOpened, setIsOpened] = useState(false)

  return (
    <Dialog open={isOpened} onOpenChange={setIsOpened}>
      <Dialog.Trigger asChild>
        <Action variant="text" aria-label="Ajouter une absence">
          Ajouter
        </Action>
      </Dialog.Trigger>

      <Dialog.Content variant="info">
        <AbsenceForm onDone={() => setIsOpened(false)} />
      </Dialog.Content>
    </Dialog>
  )
}

function AbsenceForm({
  absence,
  onDone,
}: {
  absence?: Absence
  onDone: () => void
}) {
  const fetcher = useFetcher<typeof action>()
  const [startDate, setStartDate] = useState(toIsoDateValue(absence?.startDate))
  const errors = fetcher.data?.absenceErrors
  const isDone =
    fetcher.state === "idle" && fetcher.data != null && errors == null

  useEffect(() => {
    if (isDone) {
      onDone()
    }
    // Only when the state changes, the callback is not stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDone])

  return (
    <fetcher.Form method="POST" noValidate className="flex flex-col gap-4">
      <Dialog.Header>
        {absence == null ? "Ajouter une absence" : "Modifier l’absence"}
      </Dialog.Header>

      <input
        type="hidden"
        name={ActionFormData.keys.action}
        value={absence == null ? "ADD_ABSENCE" : "UPDATE_ABSENCE"}
      />

      {absence != null ? (
        <input
          type="hidden"
          name={ActionFormData.keys.absenceId}
          value={absence.id}
        />
      ) : null}

      <DateField
        label="Premier jour d’absence"
        name={AbsenceFormData.keys.startDate}
        errors={errors}
        value={startDate}
        onChange={(event) => setStartDate(event.target.value)}
      />

      <DateField
        label="Dernier jour d’absence"
        name={AbsenceFormData.keys.endDate}
        errors={errors}
        min={startDate}
        defaultValue={toIsoDateValue(absence?.endDate)}
      />

      <Dialog.Actions>
        <Dialog.CloseAction>Annuler</Dialog.CloseAction>
        <Dialog.ConfirmAction type="submit" disabled={fetcher.state !== "idle"}>
          Enregistrer
        </Dialog.ConfirmAction>
      </Dialog.Actions>
    </fetcher.Form>
  )
}

function DateField({
  errors,
  label,
  name,
  ...props
}: Pick<
  React.ComponentPropsWithoutRef<typeof Input>,
  "defaultValue" | "min" | "onChange" | "value"
> & {
  errors?: AbsenceErrors
  label: string
  name: keyof AbsenceErrors
}) {
  const id = useId()
  const errorId = `${id}-error`
  const error = errors?.[name]?.join(". ")

  return (
    <Form.Field>
      <Form.Label htmlFor={id}>
        {label} <RequiredStar />
      </Form.Label>

      <Input
        {...props}
        id={id}
        type="date"
        name={name}
        hasError={error != null}
        aria-describedby={errorId}
      />

      {error != null ? (
        <Form.ErrorMessage id={errorId}>{error}</Form.ErrorMessage>
      ) : null}
    </Form.Field>
  )
}

function DeleteDialogContent({ absence }: { absence: Absence }) {
  const fetcher = useFetcher<typeof action>()

  return (
    <Dialog.Content variant="alert">
      <Dialog.Header>Supprimer cette absence ?</Dialog.Header>

      <Dialog.Message>
        Absence {formatAbsence(absence)}. La suppression sera visible dans
        l’historique.
      </Dialog.Message>

      <Dialog.Actions>
        <Dialog.CloseAction>Annuler</Dialog.CloseAction>

        <fetcher.Form method="POST" className="flex">
          <input
            type="hidden"
            name={ActionFormData.keys.action}
            value="DELETE_ABSENCE"
          />
          <input
            type="hidden"
            name={ActionFormData.keys.absenceId}
            value={absence.id}
          />

          <Dialog.ConfirmAction
            type="submit"
            disabled={fetcher.state !== "idle"}
          >
            Oui, supprimer
          </Dialog.ConfirmAction>
        </fetcher.Form>
      </Dialog.Actions>
    </Dialog.Content>
  )
}
