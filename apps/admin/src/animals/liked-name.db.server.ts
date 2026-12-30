import type { Animal, User } from "@animeaux/prisma/server"

import { NotFoundError } from "#i/core/errors.server.js"
import { prisma } from "#i/core/prisma.server.js"

export class LikedAnimalNameDbDelegate {
  async isLiked(name: string, currentUser: Pick<User, "id">) {
    const count = await prisma.likedAnimalName.count({
      where: { ...createNameWhere(name), userId: currentUser.id },
    })

    return count > 0
  }

  async setIsLiked(
    animalId: Animal["id"],
    isLiked: boolean,
    currentUser: Pick<User, "id">,
  ) {
    await prisma.$transaction(async (prisma) => {
      const animal = await prisma.animal.findUnique({
        where: { id: animalId },
        select: { gender: true, name: true },
      })

      if (animal == null) {
        throw new NotFoundError()
      }

      // Also avoids having the same name twice with a different case.
      await prisma.likedAnimalName.deleteMany({
        where: {
          ...createNameWhere(animal.name),
          OR: [
            { userId: currentUser.id },
            // Take over the like of an unknown user, so it can be removed.
            ...(isLiked ? [{ userId: null }] : []),
          ],
        },
      })

      if (isLiked) {
        await prisma.likedAnimalName.create({
          data: {
            name: animal.name.trim(),
            gender: animal.gender,
            userId: currentUser.id,
          },
        })
      }
    })
  }
}

function createNameWhere(name: string) {
  return { name: { equals: name.trim(), mode: "insensitive" as const } }
}
