import { cn } from "@animeaux/core"
import { FormDataDelegate } from "@animeaux/form-data"
import type { Animal } from "@animeaux/prisma"
import { zu } from "@animeaux/zod-utils"
import type { SerializeFrom } from "@remix-run/node"
import type { FetcherWithComponents } from "@remix-run/react"
import { useFormAction } from "@remix-run/react"
import { useRef, useState } from "react"
import { flushSync } from "react-dom"
import invariant from "tiny-invariant"

import { getAllAnimalPictures } from "#i/animals/pictures/all-pictures.js"
import {
  DragAndDropContextProvider,
  PictureItemPreview,
  useDragItem,
  useDropContainer,
} from "#i/animals/pictures/drag-and-drop.js"
import { MainPictureChip } from "#i/animals/pictures/main-picture-chip.js"
import { Action } from "#i/core/actions.js"
import { InlineHelper } from "#i/core/data-display/helper.js"
import type { ImageFile, ImageFileOrId } from "#i/core/data-display/image.js"
import {
  getImageId,
  IMAGE_SIZE_LIMIT_MB,
  isImageFile,
  isImageOverSize,
  readFiles,
} from "#i/core/data-display/image.js"
import { Form } from "#i/core/form-elements/form.js"
import { ImageInput } from "#i/core/form-elements/image-input.js"
import type { IconName } from "#i/generated/icon.js"
import { Icon } from "#i/generated/icon.js"

export const ActionFormData = FormDataDelegate.create(
  zu.object({
    pictures: zu.repeatable(
      zu.array(zu.string()).min(1, "Veuillez ajouter au moins une photo"),
    ),
  }),
)

export function AnimalPicturesForm({
  defaultAnimal,
  fetcher,
  leaveAction,
}: {
  /** "Annuler" or "Retour", displayed on the left of the submit action. */
  leaveAction: React.ReactNode
  defaultAnimal?: null | SerializeFrom<Pick<Animal, "avatar" | "pictures">>
  fetcher: FetcherWithComponents<{
    errors?: zu.inferFlattenedErrors<typeof ActionFormData.schema>
  }>
}) {
  const isCreate = defaultAnimal == null
  const action = useFormAction()

  const [pictures, setPictures] = useState<ImageFileOrId[]>(
    defaultAnimal == null ? [] : getAllAnimalPictures(defaultAnimal),
  )
  const [pendingPictureCount, setPendingPictureCount] = useState(0)
  const [hasImageImportError, setHasImageImportError] = useState(false)

  let formErrors = fetcher.data?.errors?.formErrors ?? []

  // Errors on the `pictures` field are displayed as form errors.
  if (fetcher.data?.errors?.fieldErrors.pictures != null) {
    formErrors = formErrors.concat(fetcher.data.errors.fieldErrors.pictures)
  }

  if (hasImageImportError) {
    formErrors = formErrors.concat([
      "Une erreur est survenue lors de l’import d’image.",
    ])
  }

  const overSizedPictureCount = pictures.filter(isImageOverSize).length
  if (overSizedPictureCount > 0) {
    formErrors = formErrors.concat([
      `${
        overSizedPictureCount === 1
          ? "1 image est trop grande."
          : `${overSizedPictureCount} images sont trop grandes.`
      } La taille maximum est de ${IMAGE_SIZE_LIMIT_MB} MiB.`,
    ])
  }

  return (
    <Form
      hasHeader
      noValidate
      onSubmit={(event) => {
        // Because we manually create the FormData to send, we need to manually
        // submit the form.
        event.preventDefault()

        if (overSizedPictureCount > 0) {
          return
        }

        const formData = new FormData()

        pictures.forEach((picture) => {
          if (!isImageOverSize(picture)) {
            const value = isImageFile(picture) ? picture.file : picture
            formData.append(ActionFormData.keys.pictures, value)
          }
        })

        if (pictures.length === 0) {
          // Because there may be no image, the FormData might be empty.
          // For some reason, submitting an empty FormData crash with a
          // "Failed to fetch" error.
          formData.set("useless", "")
        }

        fetcher.submit(formData, {
          method: "POST",
          encType: "multipart/form-data",
          action,
        })
      }}
    >
      <Form.Fields>
        <InlineHelper variant="info">
          La première photo est la principale, elle sert d’avatar. Changez
          l’ordre avec les flèches ou en glissant les photos.
        </InlineHelper>

        <Form.Errors errors={formErrors} />

        <DragAndDropContextProvider previewElement={PictureItemPreview}>
          <ImagesInput
            images={pictures}
            setImages={setPictures}
            pendingImageCount={pendingPictureCount}
            setPendingImageCount={setPendingPictureCount}
            onImportImagesFailed={() => setHasImageImportError(true)}
            hasError={fetcher.data?.errors?.fieldErrors.pictures != null}
          />
        </DragAndDropContextProvider>
      </Form.Fields>

      <Form.Actions>
        {leaveAction}

        <Action type="submit">
          {isCreate ? "Créer" : "Enregistrer"}
          <Action.Loader isLoading={fetcher.state !== "idle"} />
        </Action>
      </Form.Actions>
    </Form>
  )
}

function ImagesInput({
  images,
  setImages,
  pendingImageCount,
  setPendingImageCount,
  onImportImagesFailed,
  hasError,
}: {
  images: ImageFileOrId[]
  setImages: React.Dispatch<React.SetStateAction<ImageFileOrId[]>>
  pendingImageCount: number
  setPendingImageCount: React.Dispatch<React.SetStateAction<number>>
  onImportImagesFailed: React.Dispatch<void>
  hasError: boolean
}) {
  const listRef = useRef<HTMLUListElement>(null)
  const { pendingDropIndex } = useDropContainer({
    containerRef: listRef,
    setItems: setImages,
  })

  const imagesElement = images.map((image, index) => (
    <ImageItem
      key={getImageId(image)}
      image={image}
      index={index}
      imageCount={images.length}
      onMove={(newIndex) =>
        setImages((images) => {
          const newImages = images.filter(
            (imageToMove) => imageToMove !== image,
          )
          newImages.splice(newIndex, 0, image)
          return newImages
        })
      }
      onRemove={() =>
        setImages((images) =>
          images.filter((imageToRemove) => imageToRemove !== image),
        )
      }
    />
  ))

  // Display a placeholder at the drop index.
  if (pendingDropIndex != null) {
    imagesElement.splice(
      pendingDropIndex,
      0,
      <ImageItemPlaceholder key="placeholder" />,
    )
  }

  return (
    <ul
      ref={listRef}
      className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2 md:gap-5"
    >
      {imagesElement}

      {pendingImageCount > 0
        ? new Array(pendingImageCount)
            .fill(null)
            .map((_, index) => (
              <ImageItemPlaceholder key={`placeholder-${index}`} />
            ))
        : null}

      <ImageItemInput
        onImportImagesStart={(imageCount) =>
          setPendingImageCount((count) => count + imageCount)
        }
        onImportImagesEnd={(imageCount) =>
          setPendingImageCount((count) => count - imageCount)
        }
        onImportImages={(newImages) =>
          setImages((images) => images.concat(newImages))
        }
        onImportImagesFailed={onImportImagesFailed}
        hasError={hasError}
      />
    </ul>
  )
}

function ImageItem({
  image,
  index,
  imageCount,
  onMove,
  onRemove,
}: {
  image: ImageFileOrId
  index: number
  imageCount: number
  onMove: React.Dispatch<number>
  onRemove: () => void
}) {
  const itemRef = useRef<HTMLDivElement>(null)
  const handleRef = useRef<HTMLDivElement>(null)
  const { isDragging, isDisabled } = useDragItem({
    data: image,
    index,
    itemRef,
    handleRef,
  })

  return (
    <li
      className={cn("flex flex-col gap-1", isDragging ? "hidden" : undefined)}
    >
      <ImageInput.Preview ref={itemRef}>
        <ImageInput.PreviewImage
          alt={`Photo ${index + 1}`}
          image={image}
          sizeMapping={{ default: "300px" }}
          fallbackSize="512"
        />

        {index === 0 ? (
          <MainPictureChip className="pointer-events-none absolute top-1 left-1" />
        ) : null}

        <ImageInput.PreviewOverSizeHelper>
          Image trop grande
        </ImageInput.PreviewOverSizeHelper>

        {!isDisabled ? (
          <div
            ref={handleRef}
            draggable
            className="absolute top-1/2 left-0 flex size-10 -translate-y-1/2 cursor-move items-center justify-center opacity-75"
          >
            <Icon
              href="icon-grip-dots-vertical-solid"
              className="stroke-charte-marine icon-5 text-fond-blanc"
            />
          </div>
        ) : null}

        <ImageInput.PreviewAction
          isIconOnly
          title="Retirer"
          aria-label={`Retirer la photo ${index + 1}`}
          onClick={() => onRemove()}
        >
          <Action.Icon href="icon-trash-solid" />
        </ImageInput.PreviewAction>
      </ImageInput.Preview>

      {imageCount > 1 ? (
        <div className="flex justify-between">
          <MoveAction
            icon="icon-angles-left-solid"
            title="Mettre en premier"
            label={`Mettre la photo ${index + 1} en premier`}
            disabled={index === 0}
            onMove={() => onMove(0)}
          />

          <MoveAction
            icon="icon-angle-left-solid"
            title="Avancer"
            label={`Avancer la photo ${index + 1}`}
            disabled={index === 0}
            onMove={() => onMove(index - 1)}
          />

          <MoveAction
            icon="icon-angle-right-solid"
            title="Reculer"
            label={`Reculer la photo ${index + 1}`}
            disabled={index === imageCount - 1}
            onMove={() => onMove(index + 1)}
          />
        </div>
      ) : null}
    </li>
  )
}

function MoveAction({
  icon,
  label,
  title,
  disabled,
  onMove,
}: {
  icon: IconName
  label: string
  title: string
  disabled: boolean
  onMove: () => void
}) {
  return (
    <Action
      type="button"
      isIconOnly
      variant="ghost"
      title={title}
      aria-label={label}
      disabled={disabled}
      onClick={(event) => {
        const button = event.currentTarget
        flushSync(() => onMove())

        // The browser removes the focus from elements moved in the DOM.
        button.focus()
      }}
    >
      <Action.Icon href={icon} />
    </Action>
  )
}

function ImageItemPlaceholder() {
  return <li className="aspect-4/3 self-start rounded-3 bg-charte-creme" />
}

function ImageItemInput({
  onImportImages,
  onImportImagesEnd,
  onImportImagesFailed,
  onImportImagesStart,
  hasError,
}: {
  onImportImages: React.Dispatch<ImageFile[]>
  onImportImagesEnd: React.Dispatch<number>
  onImportImagesFailed: React.Dispatch<void>
  onImportImagesStart: React.Dispatch<number>
  hasError: boolean
}) {
  const inputRef = useRef<HTMLInputElement>(null)

  async function handleChange() {
    invariant(inputRef.current != null, "inputRef should be defined")

    if (inputRef.current.files != null) {
      const imageCount = inputRef.current.files.length
      onImportImagesStart(imageCount)

      try {
        const images = await readFiles(inputRef.current.files)
        onImportImages(images)
      } catch (error) {
        console.error("Could not import images:", error)
        onImportImagesFailed()
      } finally {
        onImportImagesEnd(imageCount)

        // Clear native input value to make sure the user can select multiple
        // times the same file.
        // https://stackoverflow.com/a/9617756
        inputRef.current.value = ""
      }
    }
  }

  return (
    <li className="flex aspect-4/3 self-start">
      <ImageInput.Native ref={inputRef} multiple onChange={handleChange} />

      <ImageInput.Trigger
        icon="icon-plus-solid"
        label="Ajouter"
        onClick={() => inputRef.current?.click()}
        hasError={hasError}
        className="w-full"
      />
    </li>
  )
}
