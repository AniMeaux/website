import type { Event } from "@animeaux/prisma/server"
import { Prisma } from "@animeaux/prisma/server"
import { DateTime } from "luxon"

import { deleteImage } from "#i/core/cloudinary.server.js"
import { NotFoundError, PrismaErrorCodes } from "#i/core/errors.server.js"
import { prisma } from "#i/core/prisma.server.js"

export class InvalidDateRangeError extends Error {}

export class EventDbDelegate {
  async create(data: EventData) {
    this.validateEvent(data)
    this.normalizeEvent(data)
    const event = await prisma.event.create({ data, select: { id: true } })
    return event.id
  }

  async update(eventId: Event["id"], data: EventData) {
    this.validateEvent(data)
    this.normalizeEvent(data)

    await prisma.$transaction(async (prisma) => {
      const event = await prisma.event.findUnique({
        where: { id: eventId },
        select: { image: true },
      })

      if (event == null) {
        throw new NotFoundError()
      }

      await prisma.event.update({ where: { id: eventId }, data })

      if (event.image !== data.image) {
        await this.deleteImageIfUnused(prisma, event.image)
      }
    })
  }

  async delete(eventId: Event["id"]) {
    try {
      const event = await prisma.event.delete({
        where: { id: eventId },
        select: { image: true },
      })

      await this.deleteImageIfUnused(prisma, event.image)
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === PrismaErrorCodes.NOT_FOUND) {
          throw new NotFoundError()
        }
      }

      throw error
    }
  }

  // Duplicated events share the same image.
  private async deleteImageIfUnused(
    prisma: Pick<Prisma.TransactionClient, "event">,
    image: Event["image"],
  ) {
    const eventCount = await prisma.event.count({ where: { image } })

    if (eventCount === 0) {
      await deleteImage(image)
    }
  }

  private validateEvent(data: EventData) {
    const startDate = DateTime.fromJSDate(data.startDate).toMillis()
    const endDate = DateTime.fromJSDate(data.endDate).toMillis()
    if (startDate > endDate || (!data.isFullDay && startDate === endDate)) {
      throw new InvalidDateRangeError()
    }
  }

  private normalizeEvent(data: EventData) {
    if (data.isFullDay) {
      data.startDate = DateTime.fromJSDate(data.startDate)
        .startOf("day")
        .toJSDate()
      data.endDate = DateTime.fromJSDate(data.endDate).endOf("day").toJSDate()
    }
  }
}

type EventData = Pick<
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
