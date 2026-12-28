import { cn, toBooleanAttribute } from "@animeaux/core"
import { FormDataDelegate } from "@animeaux/form-data"
import type { Event } from "@animeaux/prisma"
import { zu } from "@animeaux/zod-utils"
import type { SerializeFrom } from "@remix-run/node"
import type { FetcherWithComponents } from "@remix-run/react"
import { useFormAction } from "@remix-run/react"
import { forwardRef, useEffect, useRef, useState } from "react"
import invariant from "tiny-invariant"

import { Action } from "#i/core/actions.js"
import type { ImageFileOrId } from "#i/core/data-display/image.js"
import {
  IMAGE_SIZE_LIMIT_MB,
  isImageFile,
  isImageOverSize,
  readFile,
} from "#i/core/data-display/image.js"
import { toIsoDateValue } from "#i/core/dates.js"
import { Form } from "#i/core/form-elements/form.js"
import { ImageInput } from "#i/core/form-elements/image-input.js"
import { Input } from "#i/core/form-elements/input.js"
import {
  InputChoice,
  InputsChoices,
} from "#i/core/form-elements/input-choice.js"
import { RequiredStar } from "#i/core/form-elements/required-star.js"
import { Switch } from "#i/core/form-elements/switch.js"
import { Textarea } from "#i/core/form-elements/textarea.js"
import { Card } from "#i/core/layout/card.js"
import { Icon } from "#i/generated/icon.js"

export const ActionFormData = FormDataDelegate.create(
  zu.object({
    description: zu.string().trim().min(1, "Veuillez entrer une description"),
    endDate: zu.coerce.date({
      errorMap: () => ({
        message: "Veuillez entrer une date et une heure de fin valides",
      }),
    }),
    image: zu.string({ required_error: "Veuillez choisir une affiche" }),
    isFullDay: zu
      .enum(["true", "false"])
      .transform((value) => value === "true"),
    isVisible: zu.checkbox(),
    location: zu.string().trim().min(1, "Veuillez entrer un lieu"),
    startDate: zu.coerce.date({
      errorMap: () => ({
        message: "Veuillez entrer une date et une heure de début valides",
      }),
    }),
    title: zu.string().trim().min(1, "Veuillez entrer un titre"),
    url: zu.union([
      zu.literal(""),
      zu.string().url("Veuillez entrer une URL valide"),
    ]),
  }),
)

type ImageState = "loading" | "error" | { image: undefined | ImageFileOrId }

export function EventForm({
  defaultEvent,
  fetcher,
  cancelFallbackTo,
  submitLabel,
}: {
  cancelFallbackTo: string
  submitLabel: string
  defaultEvent?: Partial<
    SerializeFrom<
      Pick<
        Event,
        | "description"
        | "endDate"
        | "image"
        | "isFullDay"
        | "isVisible"
        | "location"
        | "startDate"
        | "title"
        | "url"
      >
    >
  >
  fetcher: FetcherWithComponents<{
    errors?: zu.inferFlattenedErrors<typeof ActionFormData.schema>
  }>
}) {
  const action = useFormAction()
  const [imageState, setImageState] = useState<ImageState>({
    image: defaultEvent?.image,
  })
  const [isFullDay, setIsFullDay] = useState(defaultEvent?.isFullDay ?? false)

  // Full day events, and days of the calendar, only have meaningful dates.
  const hasDefaultTimes = defaultEvent?.isFullDay === false

  const descriptionRef = useRef<HTMLTextAreaElement>(null)
  const endDateRef = useRef<HTMLInputElement>(null)
  const imageRef = useRef<HTMLInputElement>(null)
  const locationRef = useRef<HTMLInputElement>(null)
  const startDateRef = useRef<HTMLInputElement>(null)
  const titleRef = useRef<HTMLInputElement>(null)
  const urlRef = useRef<HTMLInputElement>(null)

  // Focus the first field having an error.
  useEffect(() => {
    if (fetcher.data?.errors != null) {
      if (fetcher.data.errors.formErrors.length > 0) {
        window.scrollTo({ top: 0 })
      } else if (fetcher.data.errors.fieldErrors.title != null) {
        titleRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.location != null) {
        locationRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.url != null) {
        urlRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.startDate != null) {
        startDateRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.endDate != null) {
        endDateRef.current?.focus()
      } else if (fetcher.data.errors.fieldErrors.description != null) {
        descriptionRef.current?.focus()
      }
    }
  }, [fetcher.data?.errors])

  async function handleImageChange() {
    invariant(imageRef.current != null, "imageRef should be defined")

    const [firstFile] = imageRef.current.files ?? []
    if (firstFile != null) {
      setImageState("loading")

      try {
        setImageState({ image: await readFile(firstFile) })
      } catch (error) {
        console.error("Could not import image:", error)
        setImageState("error")
      } finally {
        // Clear native input value to make sure the user can select multiple
        // times the same file.
        // https://stackoverflow.com/a/9617756
        imageRef.current.value = ""
      }
    }
  }

  let formErrors = fetcher.data?.errors?.formErrors ?? []
  if (imageState === "error") {
    formErrors = formErrors.concat([
      "Une erreur est survenue lors de l’import d’image.",
    ])
  }

  return (
    <Form
      noValidate
      className="gap-4"
      onSubmit={(event) => {
        // Because we manually create the FormData to send, we need to manually
        // submit the form.
        event.preventDefault()

        const formData = new FormData(event.currentTarget)
        mergeDateAndTime(formData, ActionFormData.keys.startDate)
        mergeDateAndTime(formData, ActionFormData.keys.endDate)

        if (
          typeof imageState === "object" &&
          imageState.image != null &&
          !isImageOverSize(imageState.image)
        ) {
          const value = isImageFile(imageState.image)
            ? imageState.image.file
            : imageState.image
          formData.set(ActionFormData.keys.image, value)
        }

        fetcher.submit(formData, {
          method: "POST",
          encType: "multipart/form-data",
          action,
        })
      }}
    >
      <Form.Errors errors={formErrors} />

      <div className="grid w-full grid-cols-1 gap-3 md:grid-cols-[minmax(0px,3fr)_minmax(0px,2fr)] md:items-start md:gap-4">
        <div className="flex flex-col gap-3 md:gap-4">
          <Card>
            <Card.Header>
              <Card.Title>L’événement</Card.Title>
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
                    type="text"
                    name={ActionFormData.keys.title}
                    defaultValue={defaultEvent?.title}
                    hasError={fetcher.data?.errors?.fieldErrors.title != null}
                    aria-describedby="title-error"
                  />

                  {fetcher.data?.errors?.fieldErrors.title != null ? (
                    <Form.ErrorMessage id="title-error">
                      {fetcher.data.errors.fieldErrors.title}
                    </Form.ErrorMessage>
                  ) : null}
                </Form.Field>
                <Form.Row>
                  <Form.Field>
                    <Form.Label htmlFor={ActionFormData.keys.location}>
                      Lieu <RequiredStar />
                    </Form.Label>

                    <Input
                      ref={locationRef}
                      id={ActionFormData.keys.location}
                      type="text"
                      name={ActionFormData.keys.location}
                      defaultValue={defaultEvent?.location}
                      hasError={
                        fetcher.data?.errors?.fieldErrors.location != null
                      }
                      aria-describedby="location-error"
                      placeholder="Ville, adresse"
                      leftAdornment={
                        <Input.Adornment>
                          <Icon href="icon-location-dot-solid" />
                        </Input.Adornment>
                      }
                    />

                    {fetcher.data?.errors?.fieldErrors.location != null ? (
                      <Form.ErrorMessage id="location-error">
                        {fetcher.data.errors.fieldErrors.location}
                      </Form.ErrorMessage>
                    ) : null}
                  </Form.Field>

                  <Form.Field>
                    <Form.Label htmlFor={ActionFormData.keys.url}>
                      Lien externe
                    </Form.Label>

                    <Input
                      ref={urlRef}
                      id={ActionFormData.keys.url}
                      type="url"
                      name={ActionFormData.keys.url}
                      defaultValue={defaultEvent?.url ?? undefined}
                      hasError={fetcher.data?.errors?.fieldErrors.url != null}
                      aria-describedby="url-error"
                      placeholder="Facebook, billetterie"
                      leftAdornment={
                        <Input.Adornment>
                          <Icon href="icon-globe-solid" />
                        </Input.Adornment>
                      }
                    />

                    {fetcher.data?.errors?.fieldErrors.url != null ? (
                      <Form.ErrorMessage id="url-error">
                        {fetcher.data.errors.fieldErrors.url}
                      </Form.ErrorMessage>
                    ) : null}
                  </Form.Field>
                </Form.Row>

                <Form.Field>
                  <Form.Label htmlFor={ActionFormData.keys.description}>
                    Description <RequiredStar />
                  </Form.Label>

                  <Textarea
                    ref={descriptionRef}
                    id={ActionFormData.keys.description}
                    name={ActionFormData.keys.description}
                    defaultValue={defaultEvent?.description}
                    aria-invalid={toBooleanAttribute(
                      fetcher.data?.errors?.fieldErrors.description != null,
                    )}
                    aria-describedby="description-error"
                    placeholder="Ce que verront les visiteurs du site"
                    rows={5}
                  />

                  {fetcher.data?.errors?.fieldErrors.description != null ? (
                    <Form.ErrorMessage id="description-error">
                      {fetcher.data.errors.fieldErrors.description}
                    </Form.ErrorMessage>
                  ) : null}
                </Form.Field>
              </Form.Fields>
            </Card.Content>
          </Card>

          <Card>
            <Card.Header>
              <Card.Title>Dates</Card.Title>
            </Card.Header>

            <Card.Content>
              <Form.Fields>
                <InputsChoices role="radiogroup" aria-label="Durée">
                  <InputChoice.Root className="basis-0">
                    <InputChoice.Radio
                      name={ActionFormData.keys.isFullDay}
                      value="false"
                      checked={!isFullDay}
                      onChange={() => setIsFullDay(false)}
                    />
                    <InputChoice.Label>Avec des horaires</InputChoice.Label>
                  </InputChoice.Root>

                  <InputChoice.Root className="basis-0">
                    <InputChoice.Radio
                      name={ActionFormData.keys.isFullDay}
                      value="true"
                      checked={isFullDay}
                      onChange={() => setIsFullDay(true)}
                    />
                    <InputChoice.Label>Journée complète</InputChoice.Label>
                  </InputChoice.Root>
                </InputsChoices>

                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-3">
                  <DateTimeField
                    ref={startDateRef}
                    name={ActionFormData.keys.startDate}
                    label={isFullDay ? "Du" : "Début"}
                    timeLabel="Heure de début"
                    defaultValue={defaultEvent?.startDate}
                    hasDefaultTime={hasDefaultTimes}
                    hasTime={!isFullDay}
                    errors={fetcher.data?.errors?.fieldErrors.startDate}
                  />

                  <DateTimeField
                    ref={endDateRef}
                    name={ActionFormData.keys.endDate}
                    label={isFullDay ? "Au" : "Fin"}
                    timeLabel="Heure de fin"
                    defaultValue={defaultEvent?.endDate}
                    hasDefaultTime={hasDefaultTimes}
                    hasTime={!isFullDay}
                    errors={fetcher.data?.errors?.fieldErrors.endDate}
                  />
                </div>
              </Form.Fields>
            </Card.Content>
          </Card>
        </div>

        <div className="flex flex-col gap-3 md:gap-4">
          <Card>
            <Card.Header>
              <Card.Title>
                Affiche <RequiredStar />
              </Card.Title>
            </Card.Header>

            <Card.Content>
              <Form.Field>
                <ImageInput.Native
                  ref={imageRef}
                  id={ActionFormData.keys.image}
                  aria-describedby="image-error"
                  onChange={handleImageChange}
                />

                {imageState === "loading" ? (
                  <span
                    aria-hidden
                    className="aspect-4/3 rounded-3 bg-charte-creme"
                  />
                ) : imageState === "error" || imageState.image == null ? (
                  <ImageInput.Trigger
                    label="Ajouter l’affiche"
                    icon="icon-camera-solid"
                    onClick={() => imageRef.current?.click()}
                    hasError={fetcher.data?.errors?.fieldErrors.image != null}
                    className="aspect-4/3"
                  />
                ) : (
                  <ImageInput.Preview>
                    <ImageInput.PreviewImage
                      alt="Affiche"
                      image={imageState.image}
                      fallbackSize="1024"
                      sizeMapping={{ default: "100vw", md: "600px" }}
                    />

                    <ImageInput.PreviewOverSizeHelper>
                      Image trop grande. La taille maximum est de{" "}
                      {IMAGE_SIZE_LIMIT_MB} MiB.
                    </ImageInput.PreviewOverSizeHelper>

                    <ImageInput.PreviewAction
                      onClick={() => imageRef.current?.click()}
                    >
                      <Action.Icon href="icon-upload-solid" />
                      Changer
                    </ImageInput.PreviewAction>
                  </ImageInput.Preview>
                )}

                {fetcher.data?.errors?.fieldErrors.image != null ? (
                  <Form.ErrorMessage id="image-error">
                    {fetcher.data.errors.fieldErrors.image}
                  </Form.ErrorMessage>
                ) : null}
              </Form.Field>
            </Card.Content>
          </Card>

          <Card>
            <Card.Header>
              <Card.Title>Sur le site</Card.Title>
            </Card.Header>

            <Card.Content>
              <Form.Field isInline>
                <div className="flex flex-col">
                  <Form.Label htmlFor={ActionFormData.keys.isVisible}>
                    Visible
                  </Form.Label>

                  <Form.HelperMessage id="isVisible-helper">
                    Sinon il reste en brouillon, seule l’équipe le voit.
                  </Form.HelperMessage>
                </div>

                <Switch
                  id={ActionFormData.keys.isVisible}
                  name={ActionFormData.keys.isVisible}
                  defaultChecked={defaultEvent?.isVisible ?? false}
                  aria-describedby="isVisible-helper"
                />
              </Form.Field>
            </Card.Content>
          </Card>
        </div>
      </div>

      <Form.Actions>
        <Form.CancelAction fallbackTo={cancelFallbackTo} />

        <Action type="submit">
          {submitLabel}
          <Action.Loader isLoading={fetcher.state !== "idle"} />
        </Action>
      </Form.Actions>
    </Form>
  )
}

const DateTimeField = forwardRef<
  React.ComponentRef<typeof Input>,
  {
    defaultValue?: string
    errors?: string[]
    hasDefaultTime: boolean
    hasTime: boolean
    label: string
    name: string
    timeLabel: string
  }
>(function DateTimeField(
  { defaultValue, errors, hasDefaultTime, hasTime, label, name, timeLabel },
  ref,
) {
  const errorId = `${name}-error`
  const timeName = getTimeName(name)

  return (
    <Form.Field>
      <div
        className={cn(
          "grid gap-3",
          hasTime
            ? "grid-cols-[minmax(0px,2fr)_minmax(0px,1fr)] md:grid-cols-2"
            : "grid-cols-1",
        )}
      >
        <Form.Field>
          <Form.Label htmlFor={name}>
            {label} <RequiredStar />
          </Form.Label>

          <Input
            ref={ref}
            id={name}
            type="date"
            name={name}
            defaultValue={toIsoDateValue(defaultValue)}
            hasError={errors != null}
            aria-describedby={errorId}
          />
        </Form.Field>

        {hasTime ? (
          <Form.Field>
            <Form.Label htmlFor={timeName}>à</Form.Label>

            <Input
              id={timeName}
              type="time"
              name={timeName}
              defaultValue={
                hasDefaultTime
                  ? toIsoDateValue(defaultValue, { hasTime: true }).slice(11)
                  : undefined
              }
              hasError={errors != null}
              aria-label={timeLabel}
              aria-describedby={errorId}
            />
          </Form.Field>
        ) : null}
      </div>

      {errors != null ? (
        <Form.ErrorMessage id={errorId}>{errors}</Form.ErrorMessage>
      ) : null}
    </Form.Field>
  )
})

function getTimeName(name: string) {
  return `${name}-time`
}

/** Dates and times have their own input but are sent as a single value. */
function mergeDateAndTime(formData: FormData, name: string) {
  const timeName = getTimeName(name)
  const date = formData.get(name)
  const time = formData.get(timeName)
  formData.delete(timeName)

  // The time input only exists for events that don't last full days.
  if (time != null) {
    // A missing time makes the whole value invalid.
    formData.set(name, `${date}T${time || "?"}`)
  }
}
