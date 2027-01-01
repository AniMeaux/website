import type { SerializeFrom } from "@remix-run/node"
import { useFetcher } from "@remix-run/react"
import { DateTime } from "luxon"
import { useEffect, useId, useState } from "react"

import type { getComments } from "#i/comments/db.server.js"
import type { CommentActionData, CommentErrors } from "#i/comments/form-data.js"
import {
  CommentActionFormData,
  CommentUpdateFormData,
  formatCommentDate,
  getCommentTimeValue,
  NOTE_LABEL,
} from "#i/comments/form-data.js"
import { Action } from "#i/core/actions.js"
import { Comment } from "#i/core/data-display/comment.js"
import { toIsoDateValue } from "#i/core/dates.js"
import { Form } from "#i/core/form-elements/form.js"
import { Input } from "#i/core/form-elements/input.js"
import { RequiredStar } from "#i/core/form-elements/required-star.js"
import { Textarea } from "#i/core/form-elements/textarea.js"
import { Card } from "#i/core/layout/card.js"
import { Dialog } from "#i/core/popovers/dialog.js"
import { MoreMenu } from "#i/core/popovers/more-menu.js"

type CommentData = SerializeFrom<
  Awaited<ReturnType<typeof getComments>>
>[number]

/** Older comments are hidden until the user asks for them. */
const COLLAPSED_COUNT = 3

/** The action of the current page must use `handleCommentAction`. */
export function CommentsCard({ comments }: { comments: CommentData[] }) {
  const [isExpanded, setIsExpanded] = useState(false)
  const listId = useId()
  const canCollapse = comments.length > COLLAPSED_COUNT
  const visibleComments =
    canCollapse && !isExpanded ? comments.slice(0, COLLAPSED_COUNT) : comments

  return (
    <Card>
      <Card.Header>
        <Card.Title>Commentaires privés</Card.Title>
      </Card.Header>

      <Card.Content>
        <AddForm />

        {comments.length > 0 ? (
          <ul id={listId} className="flex flex-col gap-3">
            {visibleComments.map((comment) => (
              <li key={comment.id}>
                <CommentItem comment={comment} />
              </li>
            ))}
          </ul>
        ) : null}

        {canCollapse ? (
          <Action
            variant="text"
            aria-expanded={isExpanded}
            aria-controls={listId}
            onClick={() => setIsExpanded((isExpanded) => !isExpanded)}
            className="self-start"
          >
            {isExpanded
              ? "Masquer les plus anciens"
              : `Voir les ${comments.length} commentaires`}
          </Action>
        ) : null}
      </Card.Content>
    </Card>
  )
}

function AddForm() {
  const [text, setText] = useState("")
  const { errors, fetcher } = useCommentFetcher(() => setText(""))

  return (
    <fetcher.Form method="POST" noValidate className="flex flex-col gap-2">
      <ActionInputs action="ADD_COMMENT" />

      <TextField
        isLabelHidden
        label="Nouveau commentaire"
        placeholder="Ajouter un commentaire"
        errors={errors}
        rows={2}
        value={text}
        onChange={(event) => setText(event.target.value)}
      />

      <Action
        type="submit"
        variant="secondary"
        disabled={fetcher.state !== "idle"}
        className="self-end"
      >
        Ajouter
      </Action>
    </fetcher.Form>
  )
}

function CommentItem({ comment }: { comment: CommentData }) {
  const [isEditing, setIsEditing] = useState(false)
  const authorName = comment.authorName ?? NOTE_LABEL
  const details = [
    comment.effectiveDate == null
      ? null
      : formatCommentDate(comment.effectiveDate),
    comment.isEdited ? "modifié" : null,
  ].filter((detail) => detail != null)

  return (
    <Comment
      author={{ name: authorName, date: details.join(" · ") }}
      icon={comment.authorName == null ? "icon-file-solid" : undefined}
      actions={
        comment.canEdit ? (
          <>
            <MoreMenu
              variant="ghost"
              label={
                comment.authorName == null
                  ? "Actions pour l’ancienne note"
                  : `Actions pour le commentaire de ${authorName}`
              }
            >
              <MoreMenu.ActionItem
                icon="icon-pen-solid"
                onSelect={() => setIsEditing(true)}
              >
                Modifier
              </MoreMenu.ActionItem>

              <MoreMenu.DeleteItem>
                <DeleteDialogContent comment={comment} />
              </MoreMenu.DeleteItem>
            </MoreMenu>

            <Dialog open={isEditing} onOpenChange={setIsEditing}>
              <Dialog.Content variant="info">
                <EditForm
                  comment={comment}
                  onDone={() => setIsEditing(false)}
                />
              </Dialog.Content>
            </Dialog>
          </>
        ) : null
      }
    >
      {comment.text}
    </Comment>
  )
}

function EditForm({
  comment,
  onDone,
}: {
  comment: CommentData
  onDone: () => void
}) {
  const { errors, fetcher } = useCommentFetcher(onDone)
  const id = useId()
  const dateError = errors?.date?.join(". ")

  return (
    <fetcher.Form method="POST" noValidate className="flex flex-col gap-4">
      <Dialog.Header>Modifier le commentaire</Dialog.Header>

      <ActionInputs action="UPDATE_COMMENT" comment={comment} />

      <TextField
        label="Commentaire"
        errors={errors}
        rows={5}
        defaultValue={comment.text}
      />

      <Form.Field>
        <div className="grid grid-cols-2 gap-2">
          <Form.Field>
            <Form.Label htmlFor={`${id}-date`}>
              Date {comment.authorName == null ? null : <RequiredStar />}
            </Form.Label>

            <Input
              id={`${id}-date`}
              type="date"
              name={CommentUpdateFormData.keys.date}
              max={toIsoDateValue(DateTime.now().toJSDate())}
              defaultValue={toIsoDateValue(comment.effectiveDate)}
              hasError={dateError != null}
              aria-describedby={`${id}-message`}
            />
          </Form.Field>

          <Form.Field>
            <Form.Label htmlFor={`${id}-time`}>Heure</Form.Label>

            <Input
              id={`${id}-time`}
              type="time"
              name={CommentUpdateFormData.keys.time}
              defaultValue={getCommentTimeValue(comment.effectiveDate)}
              hasError={dateError != null}
              aria-describedby={`${id}-message`}
            />
          </Form.Field>
        </div>

        {dateError != null ? (
          <Form.ErrorMessage id={`${id}-message`}>
            {dateError}
          </Form.ErrorMessage>
        ) : (
          <Form.HelperMessage id={`${id}-message`}>
            {comment.authorName == null
              ? "Laissez vide si vous ne la connaissez pas"
              : "L’heure est facultative"}
          </Form.HelperMessage>
        )}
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

function DeleteDialogContent({ comment }: { comment: CommentData }) {
  const { fetcher } = useCommentFetcher()

  return (
    <Dialog.Content variant="alert">
      <Dialog.Header>Supprimer ce commentaire ?</Dialog.Header>

      <Dialog.Message>
        Son texte restera visible dans l’historique.
      </Dialog.Message>

      <Dialog.Actions>
        <Dialog.CloseAction>Annuler</Dialog.CloseAction>

        <fetcher.Form method="POST" className="flex">
          <ActionInputs action="DELETE_COMMENT" comment={comment} />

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

function ActionInputs({
  action,
  comment,
}: {
  action: "ADD_COMMENT" | "DELETE_COMMENT" | "UPDATE_COMMENT"
  comment?: CommentData
}) {
  return (
    <>
      <input
        type="hidden"
        name={CommentActionFormData.keys.action}
        value={action}
      />

      {comment != null ? (
        <input
          type="hidden"
          name={CommentActionFormData.keys.commentId}
          value={comment.id}
        />
      ) : null}
    </>
  )
}

function TextField({
  errors,
  isLabelHidden = false,
  label,
  ...props
}: Omit<React.ComponentPropsWithoutRef<typeof Textarea>, "id" | "name"> & {
  errors?: CommentErrors
  isLabelHidden?: boolean
  label: string
}) {
  const id = useId()
  const error = errors?.text?.join(". ")

  return (
    <Form.Field>
      {isLabelHidden ? null : (
        <Form.Label htmlFor={id}>
          {label} <RequiredStar />
        </Form.Label>
      )}

      <Textarea
        {...props}
        id={id}
        name={CommentUpdateFormData.keys.text}
        aria-label={isLabelHidden ? label : undefined}
        aria-invalid={error != null}
        aria-describedby={`${id}-error`}
      />

      {error != null ? (
        <Form.ErrorMessage id={`${id}-error`}>{error}</Form.ErrorMessage>
      ) : null}
    </Form.Field>
  )
}

function useCommentFetcher(onDone?: () => void) {
  const fetcher = useFetcher<CommentActionData>()
  const errors = fetcher.data?.commentErrors
  const isDone =
    fetcher.state === "idle" && fetcher.data != null && errors == null

  useEffect(() => {
    if (isDone) {
      onDone?.()
    }
    // Only when the state changes, the callback is not stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDone])

  return { errors, fetcher }
}
