import { catchError } from "@animeaux/core"
import { UserGroup } from "@animeaux/prisma/server"
import type { SubmissionResult } from "@conform-to/react"
import { parseWithZod } from "@conform-to/zod"
import type { ActionFunctionArgs } from "@remix-run/node"
import { json } from "@remix-run/node"
import type { MergeExclusive } from "type-fest"

import { db } from "#i/core/db.server.js"
import { AlreadyExistError } from "#i/core/errors.server.js"
import { Routes } from "#i/core/navigation.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"
import { actionSchema } from "#i/show/divider-type/action-schema.js"

export async function action({ request }: ActionFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [UserGroup.ADMIN])

  const formData = await request.formData()

  const submission = parseWithZod(formData, { schema: actionSchema })

  if (submission.status !== "success") {
    return json<ActionData>(
      { submissionResult: submission.reply() },
      { status: 400 },
    )
  }

  const [error, dividerTypeId] = await catchError(() =>
    db.show.dividerType.create({
      label: submission.value.label,
      maxCount: submission.value.maxCount,
    }),
  )

  if (error != null) {
    if (error instanceof AlreadyExistError) {
      return json<ActionData>(
        {
          submissionResult: submission.reply({
            fieldErrors: { label: ["La cloison existe déjà"] },
          }),
        },
        { status: 400 },
      )
    }

    throw error
  }

  return json<ActionData>({
    redirectTo: Routes.show.dividerTypes.id(dividerTypeId).toString(),
  })
}

type ActionData = MergeExclusive<
  { redirectTo: string },
  { submissionResult: SubmissionResult<string[]> }
>
