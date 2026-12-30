import type { User } from "@animeaux/prisma/server"

import type { CommentResource } from "#i/comments/db.server.js"
import {
  createComment,
  deleteComment,
  ForbiddenCommentError,
  InvalidCommentDateError,
  updateComment,
} from "#i/comments/db.server.js"
import type { CommentActionData } from "#i/comments/form-data.js"
import {
  CommentActionFormData,
  CommentFormData,
  CommentUpdateFormData,
  parseCommentDate,
} from "#i/comments/form-data.js"
import { NotFoundError } from "#i/core/errors.server.js"
import { badRequest, forbidden, notFound } from "#i/core/response.server.js"

/** Returns `null` when the action is not about comments. */
export async function handleCommentAction(
  resource: CommentResource,
  rawFormData: FormData,
  currentUser: Pick<User, "groups" | "id">,
): Promise<null | CommentActionData> {
  const formData = CommentActionFormData.safeParse(rawFormData)
  if (!formData.success) {
    return null
  }

  const { action, commentId } = formData.data

  try {
    if (action === "ADD_COMMENT") {
      const comment = CommentFormData.safeParse(rawFormData)
      if (!comment.success) {
        return { commentErrors: comment.error.flatten().fieldErrors }
      }

      await createComment(resource, comment.data, currentUser)
      return {}
    }

    if (commentId == null) {
      throw badRequest()
    }

    if (action === "DELETE_COMMENT") {
      await deleteComment(resource, commentId, currentUser)
      return {}
    }

    const comment = CommentUpdateFormData.safeParse(rawFormData)
    if (!comment.success) {
      return { commentErrors: comment.error.flatten().fieldErrors }
    }

    const { text, ...date } = comment.data

    await updateComment(
      resource,
      commentId,
      { effectiveDate: parseCommentDate(date), text },
      currentUser,
    )
    return {}
  } catch (error) {
    if (error instanceof NotFoundError) {
      throw notFound()
    }

    if (error instanceof ForbiddenCommentError) {
      throw forbidden()
    }

    if (error instanceof InvalidCommentDateError) {
      return {
        commentErrors: {
          date: ["Veuillez entrer une date valide et passée"],
        },
      }
    }

    throw error
  }
}
