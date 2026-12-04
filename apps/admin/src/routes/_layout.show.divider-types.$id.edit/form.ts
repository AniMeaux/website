import { useForm as useFormBase } from "@conform-to/react"
import { getZodConstraint, parseWithZod } from "@conform-to/zod"
import { useFetcher, useLoaderData } from "@remix-run/react"

import { useBackIfPossible } from "#i/core/navigation.js"
import { actionSchema } from "#i/show/divider-type/action-schema.js"

import type { action } from "./action.server.js"
import type { loader } from "./loader.server.js"

export function useFormRoot() {
  const { dividerType } = useLoaderData<typeof loader>()
  const fetcher = useFetcher<typeof action>()

  useBackIfPossible({
    fallbackRedirectTo:
      fetcher.data != null && "redirectTo" in fetcher.data
        ? fetcher.data.redirectTo
        : undefined,
  })

  const [form, fields] = useFormBase({
    id: "divider-type-edit",
    constraint: getZodConstraint(actionSchema),
    shouldValidate: "onBlur",
    lastResult:
      fetcher.data != null && "submissionResult" in fetcher.data
        ? fetcher.data.submissionResult
        : undefined,

    defaultValue: {
      label: dividerType.label,
      maxCount: dividerType.maxCount,
    },

    onValidate: ({ formData }) =>
      parseWithZod(formData, { schema: actionSchema }),
  })

  return [form, fields, fetcher] as const
}
