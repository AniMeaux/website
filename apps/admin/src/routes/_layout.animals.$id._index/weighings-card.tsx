import { Status } from "@animeaux/prisma"
import type { SerializeFrom } from "@remix-run/node"
import { useFetcher, useLoaderData } from "@remix-run/react"
import { DateTime } from "luxon"
import { useEffect, useId, useState } from "react"

import type { WeighingErrors } from "#i/animals/weighings/form-data.js"
import { WeighingFormData } from "#i/animals/weighings/form-data.js"
import {
  SORTED_WEIGHERS,
  WEIGHER_AGENT_TRANSLATION,
  WEIGHER_TRANSLATION,
} from "#i/animals/weighings/weigher.js"
import { formatKilograms, formatWeight } from "#i/animals/weighings/weight.js"
import { Action } from "#i/core/actions.js"
import { SimpleEmpty } from "#i/core/data-display/empty.js"
import { toIsoDateValue } from "#i/core/dates.js"
import { Form } from "#i/core/form-elements/form.js"
import type { InputProps } from "#i/core/form-elements/input.js"
import { Input } from "#i/core/form-elements/input.js"
import { RequiredStar } from "#i/core/form-elements/required-star.js"
import { Select } from "#i/core/form-elements/select.js"
import { Card } from "#i/core/layout/card.js"
import { Dialog } from "#i/core/popovers/dialog.js"
import { MoreMenu } from "#i/core/popovers/more-menu.js"

import { ActionFormData } from "./action-form-data.js"
import { formatDate } from "./health-items.js"
import type { action, loader } from "./route.js"
import { WeighingsChart } from "./weighings-chart.js"

type Weighing = NonNullable<
  SerializeFrom<loader>["animal"]["weighings"]
>[number]

const VISIBLE_COUNT = 3

export function WeighingsCard() {
  const { animal, canEdit } = useLoaderData<loader>()
  const [isExpanded, setIsExpanded] = useState(false)
  const { weighings } = animal

  // Volunteers can't see the weighings.
  if (weighings == null) {
    return null
  }

  const isDeceased = animal.status === Status.DECEASED
  const visibleWeighings = isExpanded
    ? weighings
    : weighings.slice(0, VISIBLE_COUNT)

  return (
    <Card>
      <Card.Header>
        <Card.Title>Poids</Card.Title>

        {canEdit && weighings.length > 0 ? (
          <AddAction>
            <Action variant="text" aria-label="Ajouter une pesée">
              Ajouter
            </Action>
          </AddAction>
        ) : null}
      </Card.Header>

      <Card.Content>
        {weighings.length === 0 ? (
          <SimpleEmpty
            isCompact
            isPollenHidden={isDeceased}
            titleElementType="h3"
            title="Aucune pesée"
            message={
              isDeceased || !canEdit
                ? "Cette fiche n’a pas de pesée."
                : "Ajoutez une première pesée pour suivre son poids."
            }
            action={
              canEdit ? (
                <AddAction>
                  <Action variant="secondary">Ajouter une pesée</Action>
                </AddAction>
              ) : null
            }
          />
        ) : (
          <>
            {weighings.length > 1 ? (
              <WeighingsChart points={[...weighings].reverse()} />
            ) : null}

            <ul className="flex flex-col">
              {visibleWeighings.map((weighing) => (
                <WeighingItem key={weighing.id} weighing={weighing} />
              ))}
            </ul>

            {weighings.length === 1 ? (
              <p className="text-caption-default text-texte-secondaire">
                La courbe s’affichera à partir de deux pesées.
              </p>
            ) : null}

            {weighings.length > VISIBLE_COUNT ? (
              <Action
                variant="text"
                aria-expanded={isExpanded}
                onClick={() => setIsExpanded((isExpanded) => !isExpanded)}
                className="self-start"
              >
                {isExpanded
                  ? "Voir moins"
                  : `Voir les ${weighings.length} pesées`}
              </Action>
            ) : null}
          </>
        )}
      </Card.Content>
    </Card>
  )
}

function WeighingItem({ weighing }: { weighing: Weighing }) {
  const { canEdit } = useLoaderData<loader>()
  const [isEditing, setIsEditing] = useState(false)

  return (
    <li className="flex min-h-13 items-center gap-2 border-t border-bordure-ligne py-1 first:border-t-0">
      <p className="flex min-w-0 flex-1 flex-wrap gap-x-3">
        <strong className="text-body-emphasis">
          {formatWeight(weighing.weightInGrams)}
        </strong>

        <span className="min-w-0 wrap-break-word text-texte-secondaire">
          {formatDate(weighing.date)}
          {weighing.weighedBy != null
            ? `, par ${WEIGHER_AGENT_TRANSLATION[weighing.weighedBy]}`
            : null}
        </span>
      </p>

      {canEdit ? (
        <>
          {" "}
          <MoreMenu
            variant="ghost"
            label={`Actions pour la pesée du ${formatDate(weighing.date)}`}
          >
            <MoreMenu.ActionItem
              icon="icon-pen-solid"
              onSelect={() => setIsEditing(true)}
            >
              Modifier
            </MoreMenu.ActionItem>

            <MoreMenu.DeleteItem>
              <DeleteDialogContent weighing={weighing} />
            </MoreMenu.DeleteItem>
          </MoreMenu>
          <Dialog open={isEditing} onOpenChange={setIsEditing}>
            <Dialog.Content variant="info">
              <WeighingForm
                weighing={weighing}
                onDone={() => setIsEditing(false)}
              />
            </Dialog.Content>
          </Dialog>
        </>
      ) : null}
    </li>
  )
}

function AddAction({ children }: { children: React.ReactNode }) {
  const [isOpened, setIsOpened] = useState(false)

  return (
    <Dialog open={isOpened} onOpenChange={setIsOpened}>
      <Dialog.Trigger asChild>{children}</Dialog.Trigger>

      <Dialog.Content variant="info">
        <WeighingForm onDone={() => setIsOpened(false)} />
      </Dialog.Content>
    </Dialog>
  )
}

function WeighingForm({
  weighing,
  onDone,
}: {
  weighing?: Weighing
  onDone: () => void
}) {
  const { animal } = useLoaderData<loader>()
  const fetcher = useFetcher<action>()
  const weighedById = useId()
  const errors = fetcher.data?.weighingErrors
  const isDone =
    fetcher.state === "idle" && fetcher.data != null && errors == null

  useEffect(() => {
    if (isDone) {
      onDone()
    }
    // Only when the state changes, the callback is not stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDone])

  const lastWeighing = animal.weighings?.find(({ id }) => id !== weighing?.id)
  const today = toIsoDateValue(DateTime.now().toJSDate())

  return (
    <fetcher.Form method="POST" noValidate className="flex flex-col gap-4">
      <Dialog.Header>
        {weighing == null ? "Ajouter une pesée" : "Modifier la pesée"}
      </Dialog.Header>

      <input
        type="hidden"
        name={ActionFormData.keys.action}
        value={weighing == null ? "ADD_WEIGHING" : "UPDATE_WEIGHING"}
      />

      {weighing != null ? (
        <input
          type="hidden"
          name={ActionFormData.keys.weighingId}
          value={weighing.id}
        />
      ) : null}

      <Field
        isRequired
        label="Poids en kg"
        name={WeighingFormData.keys.weight}
        errors={errors}
        inputMode="decimal"
        defaultValue={
          weighing == null ? undefined : formatKilograms(weighing.weightInGrams)
        }
        helper={
          lastWeighing != null
            ? `${weighing == null ? "Dernière pesée" : "Autre pesée la plus récente"} : ${formatWeight(lastWeighing.weightInGrams)} le ${formatDate(lastWeighing.date)}`
            : "Par exemple 4,2 ou 0,120"
        }
      />

      <Field
        isRequired
        label="Date"
        name={WeighingFormData.keys.date}
        errors={errors}
        type="date"
        max={today}
        defaultValue={weighing == null ? today : toIsoDateValue(weighing.date)}
      />

      <Form.Field>
        <Form.Label htmlFor={weighedById}>Pesé par</Form.Label>

        <Select
          id={weighedById}
          name={WeighingFormData.keys.weighedBy}
          defaultValue={weighing?.weighedBy ?? ""}
        >
          <option value="">Non renseigné</option>

          {SORTED_WEIGHERS.map((weigher) => (
            <option key={weigher} value={weigher}>
              {WEIGHER_TRANSLATION[weigher]}
            </option>
          ))}
        </Select>
      </Form.Field>

      <Dialog.Actions>
        <Dialog.CloseAction>Annuler</Dialog.CloseAction>
        <Dialog.ConfirmAction type="submit" disabled={fetcher.state !== "idle"}>
          Enregistrer
        </Dialog.ConfirmAction>
      </Dialog.Actions>
    </fetcher.Form>
  )
}

function Field({
  errors,
  helper,
  isRequired = false,
  label,
  name,
  ...props
}: Pick<InputProps, "defaultValue" | "inputMode" | "max" | "type"> & {
  errors?: WeighingErrors
  helper?: string
  isRequired?: boolean
  label: string
  name: keyof WeighingErrors
}) {
  const id = useId()
  const messageId = `${id}-message`
  const error = errors?.[name]?.join(". ")

  return (
    <Form.Field>
      <Form.Label htmlFor={id}>
        {label} {isRequired ? <RequiredStar /> : null}
      </Form.Label>

      <Input
        {...props}
        id={id}
        name={name}
        autoComplete="off"
        hasError={error != null}
        aria-describedby={messageId}
      />

      {error != null ? (
        <Form.ErrorMessage id={messageId}>{error}</Form.ErrorMessage>
      ) : helper != null ? (
        <Form.HelperMessage id={messageId}>{helper}</Form.HelperMessage>
      ) : null}
    </Form.Field>
  )
}

function DeleteDialogContent({ weighing }: { weighing: Weighing }) {
  const fetcher = useFetcher<action>()

  return (
    <Dialog.Content variant="alert">
      <Dialog.Header>Supprimer cette pesée ?</Dialog.Header>

      <Dialog.Message>
        {formatWeight(weighing.weightInGrams)} le {formatDate(weighing.date)}.
        La suppression sera visible dans l’historique.
      </Dialog.Message>

      <Dialog.Actions>
        <Dialog.CloseAction>Annuler</Dialog.CloseAction>

        <fetcher.Form method="POST" className="flex">
          <input
            type="hidden"
            name={ActionFormData.keys.action}
            value="DELETE_WEIGHING"
          />
          <input
            type="hidden"
            name={ActionFormData.keys.weighingId}
            value={weighing.id}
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
