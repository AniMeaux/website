import { UserGroup } from "@animeaux/prisma"
import { safeParseRouteParam, zu } from "@animeaux/zod-utils"
import type { SubmissionResult } from "@conform-to/react"
import { getFormProps } from "@conform-to/react"
import { parseWithZod } from "@conform-to/zod"
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node"
import { json } from "@remix-run/node"
import type { MetaFunction } from "@remix-run/react"
import type { MergeExclusive } from "type-fest"

import { Action } from "#i/core/actions.js"
import { ErrorPage, getErrorTitle } from "#i/core/data-display/error-page.js"
import { db } from "#i/core/db.server.js"
import { Form } from "#i/core/form-elements/form.js"
import { PageLayout } from "#i/core/layout/page.js"
import { Routes, useRouteId } from "#i/core/navigation.js"
import { getPageTitle } from "#i/core/page-title.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"

import { ActionSchema } from "./action.js"
import { FieldsetOnStandAnimation } from "./fieldset-on-stand-animation.js"
import { FieldsetStatus } from "./fieldset-status.js"
import { FormProvider, useFormRoot } from "./form.js"

export async function loader({ request, params }: LoaderFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.SHOW_ORGANIZER,
  ])

  const routeParams = safeParseRouteParam(RouteParamsSchema, params)

  const exhibitor = await db.show.exhibitor.findUnique(routeParams.id, {
    select: {
      name: true,
      onStandAnimations: true,
      onStandAnimationsStatus: true,
      onStandAnimationsStatusMessage: true,
    },
  })

  return json({ exhibitor })
}

const RouteParamsSchema = zu.object({
  id: zu.string().uuid(),
})

export const meta: MetaFunction<typeof loader> = ({ data }) => {
  return [
    {
      title: getPageTitle(
        data?.exhibitor.name != null
          ? [`Modifier ${data.exhibitor.name}`, "Animations sur stand"]
          : getErrorTitle(404),
      ),
    },
  ]
}

type ActionData = MergeExclusive<
  { redirectTo: string },
  { submissionResult: SubmissionResult<string[]> }
>

export async function action({ request, params }: ActionFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.SHOW_ORGANIZER,
  ])

  const routeParams = safeParseRouteParam(RouteParamsSchema, params)

  const formData = await request.formData()

  const submission = parseWithZod(formData, { schema: ActionSchema })

  if (submission.status !== "success") {
    return json<ActionData>(
      { submissionResult: submission.reply() },
      { status: 400 },
    )
  }

  await db.show.exhibitor.updateOnStandAnimations(routeParams.id, {
    onStandAnimations: submission.value.onStandAnimations || null,
    onStandAnimationsStatus: submission.value.status,
    onStandAnimationsStatusMessage: submission.value.statusMessage || null,
  })

  return json<ActionData>({
    redirectTo: Routes.show.exhibitors.id(routeParams.id).toString(),
  })
}

export function ErrorBoundary() {
  return (
    <PageLayout.Content className="grid grid-cols-1">
      <ErrorPage />
    </PageLayout.Content>
  )
}

export default function Route() {
  const id = useRouteId()
  const [form, fields, fetcher] = useFormRoot()

  return (
    <FormProvider form={form} fields={fields}>
      <PageLayout.Content className="grid grid-cols-1 justify-center md:grid-cols-[minmax(0,600px)]">
        <fetcher.Form
          {...getFormProps(form)}
          method="POST"
          className="grid grid-cols-1 gap-3 md:gap-5"
        >
          <FieldsetStatus />
          <FieldsetOnStandAnimation />

          <Form.Actions className="px-4 md:px-0">
            <Form.CancelAction
              fallbackTo={Routes.show.exhibitors.id(id).toString()}
            />

            <Action type="submit">
              Enregistrer
              <Action.Loader isLoading={fetcher.state !== "idle"} />
            </Action>
          </Form.Actions>
        </fetcher.Form>
      </PageLayout.Content>
    </FormProvider>
  )
}
