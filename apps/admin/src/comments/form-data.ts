import { FormDataDelegate } from "@animeaux/form-data"
import { zu } from "@animeaux/zod-utils"
import { DateTime } from "luxon"

export const CommentActionFormData = FormDataDelegate.create(
  zu.object({
    action: zu.enum(["ADD_COMMENT", "DELETE_COMMENT", "UPDATE_COMMENT"]),
    commentId: zu.string().uuid().optional(),
  }),
)

export const CommentFormData = FormDataDelegate.create(
  zu.object({
    text: zu.string().trim().min(1, "Veuillez écrire un commentaire"),
  }),
)

export const CommentUpdateFormData = FormDataDelegate.create(
  CommentFormData.schema.extend({
    /** Empty when it's unknown. */
    date: zu.string(),
    time: zu.string(),
  }),
)

/**
 * Uses the time zone of the app instead of the one of the server. The time is
 * optional, as only the day is known for old comments.
 */
export function parseCommentDate({
  date,
  time,
}: {
  date: string
  time: string
}) {
  return date === ""
    ? null
    : DateTime.fromISO(`${date}T${time || "00:00"}`).toJSDate()
}

export function formatCommentDate(isoDate: string) {
  const date = DateTime.fromISO(isoDate)

  return date.toLocaleString(
    hasTime(date) ? DateTime.DATETIME_MED : DateTime.DATE_MED,
  )
}

export function getCommentTimeValue(isoDate: null | string) {
  if (isoDate == null) {
    return ""
  }

  const date = DateTime.fromISO(isoDate)
  return hasTime(date) ? date.toFormat("HH:mm") : ""
}

function hasTime(date: DateTime) {
  return +date.startOf("minute") !== +date.startOf("day")
}

/** Displayed instead of the author, when there is none. */
export const NOTE_LABEL = "Ancienne note"

export type CommentErrors = {
  [key in keyof typeof CommentUpdateFormData.keys]?: string[]
}

export type CommentActionData = { commentErrors?: CommentErrors }
