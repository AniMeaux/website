import { catchError } from "@animeaux/core"
import { Prisma } from "@animeaux/prisma/server"
import { toMerged } from "es-toolkit/object"
import type { Simplify } from "type-fest"

import {
  AlreadyExistError,
  NotFoundError,
  PrismaErrorCodes,
  ReferencedError,
} from "#i/core/errors.server.js"
import { prisma } from "#i/core/prisma.server.js"
import { notFound } from "#i/core/response.server.js"
import type { ShowDividerTypeAvailability } from "#i/show/divider-type/availability.js"

export class ShowDividerTypeDbDelegate {
  async findUnique<T extends Prisma.ShowDividerTypeSelect>(
    id: string,
    params: { select: T },
  ) {
    const dividerType = await prisma.showDividerType.findUnique({
      where: { id },
      select: params.select,
    })

    if (dividerType == null) {
      throw notFound()
    }

    return dividerType
  }

  async findUniqueWithAvailability<T extends Prisma.ShowDividerTypeSelect>(
    id: string,
    params: { select: T },
  ) {
    type Selected = Prisma.ShowDividerTypeGetPayload<{
      select: typeof params.select
    }>

    // Ensure we only use our selected properties.
    const internalSelect = {
      maxCount: true,
      exhibitors: { select: { dividerCount: true } },
    } satisfies Prisma.ShowDividerTypeSelect

    type Internal = Prisma.ShowDividerTypeGetPayload<{
      select: typeof internalSelect
    }>

    const dividerType = (await this.findUnique(id, {
      select: toMerged(internalSelect, params.select),
    })) as Internal

    const usedCount = dividerType.exhibitors.reduce(
      (usedCount, exhibitor) => usedCount + exhibitor.dividerCount,
      0,
    )

    const ratio =
      dividerType.maxCount === 0 ? 0 : usedCount / dividerType.maxCount

    const dividerTypeWithAvailability: Internal & ShowDividerTypeAvailability =
      {
        ...dividerType,
        usedCount,
        ratio,
      }

    return dividerTypeWithAvailability as Simplify<
      Selected & ShowDividerTypeAvailability
    >
  }

  async findMany<T extends Prisma.ShowDividerTypeSelect>(params: {
    select: T
  }) {
    const dividerTypes = await prisma.showDividerType.findMany({
      select: params.select,
      orderBy: { label: "asc" },
    })

    return dividerTypes
  }

  async findManyWithAvailability<
    T extends Prisma.ShowDividerTypeSelect,
  >(params: { select: T }) {
    type Selected = Prisma.ShowDividerTypeGetPayload<{
      select: typeof params.select
    }>

    // Ensure we only use our selected properties.
    const internalSelect = {
      maxCount: true,
      exhibitors: { select: { dividerCount: true } },
    } satisfies Prisma.ShowDividerTypeSelect

    type Internal = Prisma.ShowDividerTypeGetPayload<{
      select: typeof internalSelect
    }>

    const dividerTypes = (await this.findMany({
      select: toMerged(internalSelect, params.select),
    })) as Internal[]

    const dividerTypesWithAvailability = dividerTypes.map<
      Internal & ShowDividerTypeAvailability
    >((dividerType) => {
      const usedCount = dividerType.exhibitors.reduce(
        (usedCount, exhibitor) => usedCount + exhibitor.dividerCount,
        0,
      )

      const ratio =
        dividerType.maxCount === 0 ? 0 : usedCount / dividerType.maxCount

      return { ...dividerType, usedCount, ratio }
    })

    return dividerTypesWithAvailability as Simplify<
      Selected & ShowDividerTypeAvailability
    >[]
  }

  async create(data: ShowDividerTypeCreateData) {
    const [error, dividerType] = await catchError(() =>
      prisma.showDividerType.create({
        data,
        select: { id: true },
      }),
    )

    if (error != null) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === PrismaErrorCodes.UNIQUE_CONSTRAINT_FAILED) {
          throw new AlreadyExistError()
        }
      }

      throw error
    }

    return dividerType.id
  }

  async update(dividerTypeId: string, data: ShowDividerTypeUpdateData) {
    const [error] = await catchError(() =>
      prisma.showDividerType.update({
        where: { id: dividerTypeId },
        data,
        select: { id: true },
      }),
    )

    if (error != null) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        switch (error.code) {
          case PrismaErrorCodes.NOT_FOUND: {
            throw new NotFoundError()
          }

          case PrismaErrorCodes.UNIQUE_CONSTRAINT_FAILED: {
            throw new AlreadyExistError()
          }
        }
      }

      throw error
    }
  }

  async delete(dividerTypeId: string) {
    const [error] = await catchError(() =>
      prisma.showDividerType.delete({ where: { id: dividerTypeId } }),
    )

    if (error != null) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        switch (error.code) {
          case PrismaErrorCodes.NOT_FOUND: {
            throw new NotFoundError()
          }

          case PrismaErrorCodes.FOREIGN_KEY_CONSTRAINT_FAILED: {
            throw new ReferencedError()
          }
        }
      }

      throw error
    }
  }
}

type ShowDividerTypeCreateData = Pick<
  Prisma.ShowDividerTypeCreateInput,
  "label" | "maxCount"
>

type ShowDividerTypeUpdateData = Pick<
  Prisma.ShowDividerTypeUpdateInput,
  "label" | "maxCount"
>
