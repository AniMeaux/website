import type { Zippable } from "fflate"
import { zipSync } from "fflate"

import { createCloudinaryUrl } from "#i/core/data-display/image.js"

/**
 * The archive is not streamed: if a picture can't be downloaded, an error is
 * sent instead of an incomplete archive.
 */
export async function createPicturesArchive(
  pictures: { fileName: string; pictureId: string }[],
) {
  const files: Zippable = Object.fromEntries(
    await Promise.all(
      pictures.map(async ({ fileName, pictureId }) => [
        fileName,
        await downloadPicture(pictureId),
      ]),
    ),
  )

  // JPEGs are already compressed, there is nothing to gain from deflating them.
  return zipSync(files, { level: 0 })
}

async function downloadPicture(pictureId: string) {
  const response = await fetch(
    createCloudinaryUrl(process.env.CLOUDINARY_CLOUD_NAME, pictureId, {
      aspectRatio: "none",
      format: "jpg",
    }),
  )

  if (!response.ok) {
    throw new Error(
      `Could not download picture "${pictureId}": ${response.status}`,
    )
  }

  return new Uint8Array(await response.arrayBuffer())
}
