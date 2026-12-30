import { useLoaderData } from "@remix-run/react"

import { getAllAnimalPictures } from "#i/animals/pictures/all-pictures.js"
import { MainPictureChip } from "#i/animals/pictures/main-picture-chip.js"
import { getAnimalDisplayName } from "#i/animals/profile/name.js"
import { Action } from "#i/core/actions.js"
import { useDownload } from "#i/core/actions/download-trigger.js"
import { BaseLink } from "#i/core/base-link.js"
import { InlineHelper } from "#i/core/data-display/helper.js"
import { DynamicImage } from "#i/core/data-display/image.js"
import { Card } from "#i/core/layout/card.js"
import { Routes } from "#i/core/navigation.js"
import { DownloadPictureLink } from "#i/routes/downloads.picture.$id/link.js"

import type { loader } from "./route.js"

export function PicturesCard() {
  const { animal, canEdit } = useLoaderData<loader>()
  const allPictures = getAllAnimalPictures(animal)
  const download = useDownload()

  return (
    <Card>
      <Card.Header>
        <Card.Title>Photos</Card.Title>

        {allPictures.length > 1 ? (
          <Action
            variant="text"
            disabled={download.state === "loading"}
            onClick={() =>
              download.start(
                `Photos de ${getAnimalDisplayName(animal)}.zip`,
                Routes.downloads.animals.id(animal.id).pictures.toString(),
              )
            }
          >
            {download.state === "loading"
              ? "Téléchargement…"
              : "Tout télécharger"}
          </Action>
        ) : null}

        {canEdit ? (
          <Action asChild variant="text">
            <BaseLink
              to={Routes.animals.id(animal.id).edit.pictures.toString()}
            >
              Modifier
            </BaseLink>
          </Action>
        ) : null}
      </Card.Header>

      <Card.Content>
        {download.state === "error" ? (
          <InlineHelper variant="error">
            Les photos n’ont pas pu être téléchargées. Veuillez réessayer.
          </InlineHelper>
        ) : null}

        <ul className="grid grid-cols-[repeat(auto-fill,minmax(90px,1fr))] justify-center gap-2 md:grid-cols-[repeat(auto-fill,minmax(120px,1fr))] md:gap-5">
          {allPictures.map((pictureId, index) => (
            <li key={pictureId} className="relative">
              <BaseLink
                to={Routes.animals
                  .id(animal.id)
                  .pictures.pictureId(pictureId)
                  .toString()}
                className="flex aspect-4/3 rounded-2 transition-transform ease-in-out focus-ring-spaced focus-visible:focus-ring active:scale-95"
              >
                <DynamicImage
                  imageId={pictureId}
                  alt={`Photo ${index + 1} de ${getAnimalDisplayName(animal)}`}
                  sizeMapping={{ md: "200px", default: "160px" }}
                  fallbackSize="512"
                  className="w-full rounded-2"
                />
              </BaseLink>

              {index === 0 ? (
                <MainPictureChip className="pointer-events-none absolute top-1 left-1" />
              ) : null}

              <DownloadPictureLink
                pictureId={pictureId}
                fileName={`${getAnimalDisplayName(animal)} (${index + 1})`}
                title="Télécharger"
                aria-label={`Télécharger la photo ${index + 1}`}
                className="absolute right-1 bottom-1 flex size-8 items-center justify-center rounded-full bg-fond-blanc icon-4 text-charte-marine transition-[background-color,scale] ease-in-out focus-ring-spaced hover:bg-charte-creme focus-visible:focus-ring active:scale-95"
              >
                <Action.Icon href="icon-download-solid" />
              </DownloadPictureLink>
            </li>
          ))}
        </ul>
      </Card.Content>
    </Card>
  )
}
