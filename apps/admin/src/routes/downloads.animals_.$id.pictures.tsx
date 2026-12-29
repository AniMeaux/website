import { UserGroup } from "@animeaux/prisma"
import { zu } from "@animeaux/zod-utils"
import type { LoaderFunctionArgs } from "@remix-run/node"

import { getAllAnimalPictures } from "#i/animals/pictures/all-pictures.js"
import { createPicturesArchive } from "#i/animals/pictures/archive.server.js"
import { getAnimalDisplayName } from "#i/animals/profile/name.js"
import { db } from "#i/core/db.server.js"
import { assertIsDefined } from "#i/core/is-defined.server.js"
import { prisma } from "#i/core/prisma.server.js"
import { notFound } from "#i/core/response.server.js"
import { assertCurrentUserHasGroups } from "#i/current-user/groups.server.js"

const ParamsSchema = zu.object({
  id: zu.string().uuid(),
})

export async function loader({ request, params }: LoaderFunctionArgs) {
  const currentUser = await db.currentUser.get(request, {
    select: { groups: true },
  })

  assertCurrentUserHasGroups(currentUser, [
    UserGroup.ADMIN,
    UserGroup.ANIMAL_MANAGER,
    UserGroup.VETERINARIAN,
    UserGroup.VOLUNTEER,
  ])

  const paramsResult = ParamsSchema.safeParse(params)
  if (!paramsResult.success) {
    throw notFound()
  }

  const animal = await prisma.animal.findUnique({
    where: { id: paramsResult.data.id },
    select: { alias: true, avatar: true, name: true, pictures: true },
  })

  assertIsDefined(animal)

  // Some characters are not allowed in file names, or would create folders.
  const baseName = getAnimalDisplayName(animal).replace(/[\\/:*?"<>|]/g, "-")

  const archive = await createPicturesArchive(
    getAllAnimalPictures(animal).map((pictureId, index) => ({
      fileName: `${baseName} (${index + 1}).jpg`,
      pictureId,
    })),
  )

  return new Response(archive, {
    headers: { "Content-Type": "application/zip" },
  })
}
