import { FormDataDelegate } from "@animeaux/form-data"
import type { PressArticle } from "@animeaux/prisma"
import { zu } from "@animeaux/zod-utils"
import type { SerializeFrom } from "@remix-run/node"
import type { FetcherWithComponents } from "@remix-run/react"
import { useEffect, useRef, useState } from "react"

import { Action } from "#i/core/actions.js"
import { toIsoDateValue } from "#i/core/dates.js"
import { Checkbox } from "#i/core/form-elements/checkbox.js"
import { Form } from "#i/core/form-elements/form.js"
import { Input } from "#i/core/form-elements/input.js"
import { RequiredStar } from "#i/core/form-elements/required-star.js"
import { Card } from "#i/core/layout/card.js"
import { Spinner } from "#i/core/loaders/spinner.js"
import { useScrapUrlFetcher } from "#i/routes/resources.scrap-url/hook.js"

export const ActionFormData = FormDataDelegate.create(
  zu.object({
    image: zu.union([
      zu.literal(""),
      zu.string().url("Veuillez entrer une URL valide"),
    ]),
    publicationDate: zu.coerce.date({
      required_error: "Veuillez entrer une date de publication",
      invalid_type_error: "Veuillez entrer une date de publication valide",
    }),
    publisherName: zu.string().trim().min(1, "Veuillez entrer un éditeur"),
    title: zu.string().trim().min(1, "Veuillez entrer un titre"),
    url: zu.string().url("Veuillez entrer une URL valide"),
  }),
)

type State = {
  image: string
  isAutofill: boolean
  publicationDate: string
  publisherName: string
  title: string
  url: string
}

const DEFAULT_STATE: State = {
  image: "",
  isAutofill: true,
  publicationDate: "",
  publisherName: "",
  title: "",
  url: "",
}

type DefaultPressArticle = SerializeFrom<
  Pick<
    PressArticle,
    "image" | "publicationDate" | "publisherName" | "title" | "url"
  >
>

function getInitialState(defaultPressArticle?: DefaultPressArticle): State {
  if (defaultPressArticle == null) {
    return DEFAULT_STATE
  }

  return {
    image: defaultPressArticle.image ?? "",
    // Don't replace what was saved unless asked to.
    isAutofill: false,
    publicationDate: toIsoDateValue(defaultPressArticle.publicationDate),
    publisherName: defaultPressArticle.publisherName,
    title: defaultPressArticle.title,
    url: defaultPressArticle.url,
  }
}

export function PressArticleForm({
  cancelFallbackTo,
  defaultPressArticle,
  fetcher,
}: {
  cancelFallbackTo: string
  defaultPressArticle?: DefaultPressArticle
  fetcher: FetcherWithComponents<{
    errors?: zu.inferFlattenedErrors<typeof ActionFormData.schema>
  }>
}) {
  const isCreate = defaultPressArticle == null
  const [initialState] = useState(() => getInitialState(defaultPressArticle))
  const [state, setState] = useState(initialState)

  const imageRef = useRef<HTMLInputElement>(null)
  const publicationDateRef = useRef<HTMLInputElement>(null)
  const publisherNameRef = useRef<HTMLInputElement>(null)
  const titleRef = useRef<HTMLInputElement>(null)
  const urlRef = useRef<HTMLInputElement>(null)

  // Focus the first field having an error.
  useEffect(() => {
    if (fetcher.data?.errors != null) {
      if (fetcher.data.errors.formErrors.length > 0) {
        window.scrollTo({ top: 0 })
      } else if (fetcher.data.errors.fieldErrors.url != null) {
        urlRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.title != null) {
        titleRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.publisherName != null) {
        publisherNameRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.publicationDate != null) {
        publicationDateRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.image != null) {
        imageRef.current?.focus()
      }
    }
  }, [fetcher.data?.errors])

  const scrapUrlFetcher = useScrapUrlFetcher({
    url: state.url,
    isEnabled: state.isAutofill,
  })

  const scrapUrlFetcherData = scrapUrlFetcher.data
  useEffect(() => {
    setState((state) => {
      if (!state.isAutofill || scrapUrlFetcherData == null) {
        return state
      }

      return {
        isAutofill: true,
        // When editing, keep the saved values that are not found on the page.
        image: scrapUrlFetcherData.image ?? initialState.image,
        publicationDate:
          scrapUrlFetcherData.publicationDate ?? initialState.publicationDate,
        publisherName:
          scrapUrlFetcherData.publisherName ?? initialState.publisherName,
        title: scrapUrlFetcherData.title ?? initialState.title,
        url: state.url,
      }
    })
  }, [scrapUrlFetcherData, initialState])

  return (
    <Form asChild className="gap-3! md:max-w-190 md:gap-5!">
      <fetcher.Form method="POST" noValidate>
        <Form.Errors errors={fetcher.data?.errors?.formErrors} />

        <div className="flex w-full flex-col gap-3 md:gap-5">
          <Card>
            <Card.Content>
              <Form.Fields className="gap-3">
                <Form.Field>
                  <Form.Label htmlFor={ActionFormData.keys.url}>
                    Lien de l’article <RequiredStar />
                  </Form.Label>

                  <Input
                    ref={urlRef}
                    id={ActionFormData.keys.url}
                    name={ActionFormData.keys.url}
                    type="url"
                    value={state.url}
                    onChange={(event) =>
                      setState((state) => ({
                        ...state,
                        url: event.target.value,
                      }))
                    }
                    placeholder="https://"
                    hasError={fetcher.data?.errors?.fieldErrors.url != null}
                    aria-describedby="url-error"
                  />

                  {fetcher.data?.errors?.fieldErrors.url != null ? (
                    <Form.ErrorMessage id="url-error">
                      {fetcher.data.errors.fieldErrors.url}
                    </Form.ErrorMessage>
                  ) : null}
                </Form.Field>

                <Form.Field isInline>
                  <Checkbox
                    label="Remplir le reste à partir du lien"
                    name="autofill"
                    checked={state.isAutofill}
                    onChange={(event) =>
                      setState((state) => ({
                        ...state,
                        isAutofill: event.target.checked,
                      }))
                    }
                  />

                  {scrapUrlFetcher.state === "loading" ? <Spinner /> : null}
                </Form.Field>
              </Form.Fields>
            </Card.Content>
          </Card>

          <Card>
            <Card.Header>
              <Card.Title>Ce qui s’affiche sur le site</Card.Title>
            </Card.Header>

            <Card.Content>
              <Form.Fields>
                <Form.Field>
                  <Form.Label htmlFor={ActionFormData.keys.title}>
                    Titre <RequiredStar />
                  </Form.Label>

                  <Input
                    ref={titleRef}
                    id={ActionFormData.keys.title}
                    name={ActionFormData.keys.title}
                    type="text"
                    value={state.title}
                    onChange={(event) =>
                      setState((state) => ({
                        ...state,
                        title: event.target.value,
                      }))
                    }
                    disabled={state.isAutofill}
                    placeholder={
                      state.isAutofill ? "Rempli tout seul" : undefined
                    }
                    hasError={fetcher.data?.errors?.fieldErrors.title != null}
                    aria-describedby="title-error"
                  />

                  {state.isAutofill ? (
                    <input
                      type="hidden"
                      name={ActionFormData.keys.title}
                      value={state.title}
                    />
                  ) : null}

                  {fetcher.data?.errors?.fieldErrors.title != null ? (
                    <Form.ErrorMessage id="title-error">
                      {fetcher.data.errors.fieldErrors.title}
                    </Form.ErrorMessage>
                  ) : null}
                </Form.Field>

                <Form.Row>
                  <Form.Field>
                    <Form.Label htmlFor={ActionFormData.keys.publisherName}>
                      Média <RequiredStar />
                    </Form.Label>

                    <Input
                      ref={publisherNameRef}
                      id={ActionFormData.keys.publisherName}
                      name={ActionFormData.keys.publisherName}
                      type="text"
                      value={state.publisherName}
                      onChange={(event) =>
                        setState((state) => ({
                          ...state,
                          publisherName: event.target.value,
                        }))
                      }
                      disabled={state.isAutofill}
                      placeholder={
                        state.isAutofill ? "Rempli tout seul" : undefined
                      }
                      hasError={
                        fetcher.data?.errors?.fieldErrors.publisherName != null
                      }
                      aria-describedby="publisherName-error"
                    />

                    {state.isAutofill ? (
                      <input
                        type="hidden"
                        name={ActionFormData.keys.publisherName}
                        value={state.publisherName}
                      />
                    ) : null}

                    {fetcher.data?.errors?.fieldErrors.publisherName != null ? (
                      <Form.ErrorMessage id="publisherName-error">
                        {fetcher.data.errors.fieldErrors.publisherName}
                      </Form.ErrorMessage>
                    ) : null}
                  </Form.Field>

                  <Form.Field>
                    <Form.Label htmlFor={ActionFormData.keys.publicationDate}>
                      Publié le <RequiredStar />
                    </Form.Label>

                    <Input
                      ref={publicationDateRef}
                      id={ActionFormData.keys.publicationDate}
                      name={ActionFormData.keys.publicationDate}
                      type="date"
                      value={state.publicationDate}
                      onChange={(event) =>
                        setState((state) => ({
                          ...state,
                          publicationDate: event.target.value,
                        }))
                      }
                      disabled={state.isAutofill}
                      hasError={
                        fetcher.data?.errors?.fieldErrors.publicationDate !=
                        null
                      }
                      aria-describedby="publicationDate-error"
                    />

                    {state.isAutofill ? (
                      <input
                        type="hidden"
                        name={ActionFormData.keys.publicationDate}
                        value={state.publicationDate}
                      />
                    ) : null}

                    {fetcher.data?.errors?.fieldErrors.publicationDate !=
                    null ? (
                      <Form.ErrorMessage id="publicationDate-error">
                        {fetcher.data.errors.fieldErrors.publicationDate}
                      </Form.ErrorMessage>
                    ) : null}
                  </Form.Field>
                </Form.Row>

                <Form.Field>
                  <Form.Label htmlFor={ActionFormData.keys.image}>
                    Lien de l’image
                  </Form.Label>

                  <Input
                    ref={imageRef}
                    id={ActionFormData.keys.image}
                    name={ActionFormData.keys.image}
                    type="url"
                    value={state.image}
                    onChange={(event) =>
                      setState((state) => ({
                        ...state,
                        image: event.target.value,
                      }))
                    }
                    disabled={state.isAutofill}
                    placeholder="Facultatif"
                    hasError={fetcher.data?.errors?.fieldErrors.image != null}
                    aria-describedby="image-error"
                  />

                  {state.isAutofill ? (
                    <input
                      type="hidden"
                      name={ActionFormData.keys.image}
                      value={state.image}
                    />
                  ) : null}

                  {fetcher.data?.errors?.fieldErrors.image != null ? (
                    <Form.ErrorMessage id="image-error">
                      {fetcher.data.errors.fieldErrors.image}
                    </Form.ErrorMessage>
                  ) : null}
                </Form.Field>
              </Form.Fields>
            </Card.Content>
          </Card>
        </div>

        <Form.Actions className="px-4 md:px-0">
          <Form.CancelAction fallbackTo={cancelFallbackTo} />

          <Action type="submit">
            {isCreate ? "Ajouter" : "Enregistrer"}
            <Action.Loader isLoading={fetcher.state !== "idle"} />
          </Action>
        </Form.Actions>
      </fetcher.Form>
    </Form>
  )
}
