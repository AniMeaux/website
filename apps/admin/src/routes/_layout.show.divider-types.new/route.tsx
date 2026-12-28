import { getFormProps } from "@conform-to/react"
import type { MetaFunction } from "@remix-run/react"

import { Action } from "#i/core/actions.js"
import { ErrorPage } from "#i/core/data-display/error-page.js"
import { Form } from "#i/core/form-elements/form.js"
import { PageLayout } from "#i/core/layout/page.js"
import { Routes } from "#i/core/navigation.js"
import { getPageTitle } from "#i/core/page-title.js"
import { FieldsetDetails } from "#i/show/divider-type/fieldset-details.js"
import { FieldsetIdentification } from "#i/show/divider-type/fieldset-identification.js"

import { useFormRoot } from "./form.js"
import type { loader } from "./loader.server.js"

export { action } from "./action.server.js"
export { loader } from "./loader.server.js"

export const meta: MetaFunction<typeof loader> = () => {
  return [{ title: getPageTitle("Nouvelle cloison") }]
}

export function ErrorBoundary() {
  return (
    <PageLayout.Content className="grid grid-cols-1">
      <ErrorPage />
    </PageLayout.Content>
  )
}

export default function Route() {
  const [form, fields, fetcher] = useFormRoot()

  return (
    <PageLayout.Content className="grid grid-cols-1 justify-center md:grid-cols-[minmax(0,600px)]">
      <fetcher.Form
        {...getFormProps(form)}
        method="POST"
        className="grid grid-cols-1 gap-3 md:gap-5"
      >
        <FieldsetIdentification form={form} fields={fields} />

        <FieldsetDetails fields={fields} />

        <Form.Actions className="px-4 md:px-0">
          <Form.CancelAction fallbackTo={Routes.show.dividerTypes.toString()} />

          <Action type="submit">
            Créer
            <Action.Loader isLoading={fetcher.state !== "idle"} />
          </Action>
        </Form.Actions>
      </fetcher.Form>
    </PageLayout.Content>
  )
}
