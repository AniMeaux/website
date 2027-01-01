import type { Comment, Prisma, User } from "@animeaux/prisma/server"
import { UserGroup } from "@animeaux/prisma/server"
import { DateTime } from "luxon"

import { ActivityAction } from "#i/activity/action.js"
import { Activity } from "#i/activity/db.server.js"
import { COMMENT_KEY } from "#i/activity/history/fields.js"
import { ActivityResource } from "#i/activity/resource.js"
import { NotFoundError } from "#i/core/errors.server.js"
import { prisma } from "#i/core/prisma.server.js"
import { hasGroups } from "#i/users/groups.js"

export type CommentResource =
  | { animalId: string; fosterFamilyId?: undefined }
  | { animalId?: undefined; fosterFamilyId: string }

type CurrentUser = Pick<User, "groups" | "id">

/** Most recent first, those without a date are the oldest ones. */
export const COMMENTS_ARGS = {
  orderBy: [
    { effectiveDate: { sort: "desc", nulls: "last" } },
    { createdAt: "desc" },
  ],
  select: {
    author: { select: { displayName: true } },
    authorId: true,
    effectiveDate: true,
    id: true,
    text: true,
    textUpdatedAt: true,
  },
} satisfies Prisma.Animal$commentsArgs

type SelectedComment = Prisma.CommentGetPayload<typeof COMMENTS_ARGS>

export class ForbiddenCommentError extends Error {}

export class InvalidCommentDateError extends Error {}

export async function getComments(
  resource: CommentResource,
  currentUser: CurrentUser,
) {
  const comments = await prisma.comment.findMany({
    where: resource,
    ...COMMENTS_ARGS,
  })

  return comments.map(({ author, authorId, textUpdatedAt, ...comment }) => ({
    ...comment,
    authorName: author?.displayName ?? null,
    canEdit: canEditComment({ authorId }, currentUser),
    isEdited: textUpdatedAt != null,
  }))
}

export async function createComment(
  resource: CommentResource,
  { text }: Pick<Comment, "text">,
  currentUser: CurrentUser,
) {
  await assertResourceExists(resource)

  const comment = await prisma.comment.create({
    data: {
      ...resource,
      ...createCommentData(text, currentUser),
    },
    select: COMMENTS_ARGS.select,
  })

  await createActivity(resource, null, comment, currentUser)
}

export async function updateComment(
  resource: CommentResource,
  id: Comment["id"],
  { effectiveDate, text }: Pick<Comment, "effectiveDate" | "text">,
  currentUser: CurrentUser,
) {
  const { before, after } = await prisma.$transaction(async (prisma) => {
    const before = await findEditableComment(prisma, resource, id, currentUser)

    // The date is only unknown for the notes without an author.
    if (
      effectiveDate == null
        ? before.authorId != null
        : !(effectiveDate <= new Date())
    ) {
      throw new InvalidCommentDateError()
    }

    // The form ignores seconds, they are not a change.
    const isSameDate =
      effectiveDate != null &&
      before.effectiveDate != null &&
      DateTime.fromJSDate(before.effectiveDate).hasSame(
        DateTime.fromJSDate(effectiveDate),
        "minute",
      )

    const after = await prisma.comment.update({
      where: { id },
      data: {
        effectiveDate: isSameDate ? undefined : effectiveDate,
        text,
        textUpdatedAt: text === before.text.trim() ? undefined : new Date(),
      },
      select: COMMENTS_ARGS.select,
    })

    return { before, after }
  })

  await createActivity(resource, before, after, currentUser)
}

export async function deleteComment(
  resource: CommentResource,
  id: Comment["id"],
  currentUser: CurrentUser,
) {
  const comment = await prisma.$transaction(async (prisma) => {
    const comment = await findEditableComment(prisma, resource, id, currentUser)
    await prisma.comment.delete({ where: { id } })
    return comment
  })

  await createActivity(resource, comment, null, currentUser)
}

/** The comment written when creating an animal or a foster family. */
export function createFirstComment(
  text: null | string,
  currentUser: Pick<User, "id">,
) {
  if (text == null || text.trim() === "") {
    return undefined
  }

  return { create: createCommentData(text, currentUser) }
}

/** Activities only support dates at the root of the resource. */
export function serializeCommentsForActivity<
  TResource extends { comments: SelectedComment[] },
>({ comments, ...resource }: TResource) {
  return { ...resource, comments: comments.map(serializeForActivity) }
}

/**
 * Only the author and admins can edit or delete a comment. Without an author, only
 * admins can.
 */
function canEditComment(
  comment: Pick<Comment, "authorId">,
  currentUser: CurrentUser,
) {
  return (
    comment.authorId === currentUser.id ||
    hasGroups(currentUser, [UserGroup.ADMIN])
  )
}

async function findEditableComment(
  prisma: Prisma.TransactionClient,
  resource: CommentResource,
  id: Comment["id"],
  currentUser: CurrentUser,
) {
  const comment = await prisma.comment.findFirst({
    where: { ...resource, id },
    select: COMMENTS_ARGS.select,
  })

  if (comment == null) {
    throw new NotFoundError()
  }

  if (!canEditComment(comment, currentUser)) {
    throw new ForbiddenCommentError()
  }

  return comment
}

async function assertResourceExists({
  animalId,
  fosterFamilyId,
}: CommentResource) {
  const count =
    animalId != null
      ? await prisma.animal.count({ where: { id: animalId } })
      : await prisma.fosterFamily.count({ where: { id: fosterFamilyId } })

  if (count === 0) {
    throw new NotFoundError()
  }
}

function createCommentData(text: string, currentUser: Pick<User, "id">) {
  return { authorId: currentUser.id, effectiveDate: new Date(), text }
}

/** Comments are part of the history of the resource. */
async function createActivity(
  { animalId, fosterFamilyId }: CommentResource,
  before: null | SelectedComment,
  after: null | SelectedComment,
  currentUser: CurrentUser,
) {
  await Activity.create({
    currentUser,
    action: ActivityAction.Enum.UPDATE,
    ...(animalId != null
      ? { resource: ActivityResource.Enum.ANIMAL, resourceId: animalId }
      : {
          resource: ActivityResource.Enum.FOSTER_FAMILY,
          resourceId: fosterFamilyId,
        }),
    before: { [COMMENT_KEY]: before && serializeForActivity(before) },
    after: { [COMMENT_KEY]: after && serializeForActivity(after) },
  })
}

function serializeForActivity(comment: SelectedComment) {
  return {
    authorId: comment.authorId,
    authorName: comment.author?.displayName ?? null,
    effectiveDate: comment.effectiveDate?.toISOString() ?? null,
    id: comment.id,
    text: comment.text,
  }
}
