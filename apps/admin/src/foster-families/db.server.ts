import type {
  FosterFamily,
  FosterFamilyGarden,
  FosterFamilyHousing,
  FosterFamilyPreVisitType,
  Species,
} from "@animeaux/prisma/server"
import { FosterFamilyAvailability, Prisma } from "@animeaux/prisma/server"
import type { SearchParamsIO } from "@animeaux/search-params-io"
import { DateTime } from "luxon"

import { ActivityAction } from "#i/activity/action.js"
import { Activity } from "#i/activity/db.server.js"
import { ActivityResource } from "#i/activity/resource.js"
import {
  EmailAlreadyUsedError,
  NotFoundError,
  PrismaErrorCodes,
  ReferencedError,
} from "#i/core/errors.server.js"
import { orderByRank } from "#i/core/order-by-rank.js"
import { prisma } from "#i/core/prisma.server.js"
import type { FosterFamilySearchParams } from "#i/foster-families/search-params.js"
import {
  FosterFamilyEmergencies,
  FosterFamilyTab,
  FosterFamilyVisibility,
} from "#i/foster-families/search-params.js"

export class ArchiveBannedFosterFamilyError extends Error {}
export class MissingSpeciesToHostError extends Error {}
export class InvalidAvailabilityDateError extends Error {}

export class FosterFamilyDbDelegate {
  async fuzzySearch<T extends Prisma.FosterFamilySelect>(
    displayName: undefined | string,
    {
      select,
      where,
      take,
    }: {
      select: T
      where?: Prisma.FosterFamilyWhereInput
      take?: number
    },
  ) {
    // Ensure we only use our selected properties.
    const internalSelect = { id: true } satisfies Prisma.FosterFamilySelect

    // When there are no text search, return hits ordered by name.
    if (displayName == null) {
      return await prisma.fosterFamily.findMany({
        where,
        select: { ...select, ...internalSelect },
        orderBy: { displayName: "asc" },
        take,
      })
    }

    const hits = await this.getHits(displayName)

    const fosterFamilies = (await prisma.fosterFamily.findMany({
      where: { ...where, id: { in: hits.map((hit) => hit.id) } },
      select: { ...select, ...internalSelect },
    })) as Prisma.FosterFamilyGetPayload<{ select: typeof internalSelect }>[]

    return orderByRank(fosterFamilies, hits, {
      take,
    }) as Prisma.FosterFamilyGetPayload<{
      select: typeof select & typeof internalSelect
    }>[]
  }

  async delete(
    fosterFamilyId: FosterFamily["id"],
    currentUser: { id: string },
  ) {
    try {
      const fosterFamily = await prisma.fosterFamily.delete({
        where: { id: fosterFamilyId },
      })

      await Activity.create({
        currentUser,
        action: ActivityAction.Enum.DELETE,
        resource: ActivityResource.Enum.FOSTER_FAMILY,
        resourceId: fosterFamilyId,
        before: fosterFamily,
      })
    } catch (error) {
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

  async update(
    id: FosterFamily["id"],
    data: DataUpdate,
    currentUser: { id: string },
  ) {
    await prisma.$transaction(async (prisma) => {
      const currentFosterFamily = await prisma.fosterFamily.findUnique({
        where: { id },
      })

      if (currentFosterFamily == null) {
        throw new NotFoundError()
      }

      this.#normalizeUpdate(data, currentFosterFamily)
      this.#validateUpdate(data, currentFosterFamily)

      try {
        const newFosterFamily = await prisma.fosterFamily.update({
          where: { id },
          data,
        })

        await Activity.create({
          currentUser,
          action: ActivityAction.Enum.UPDATE,
          resource: ActivityResource.Enum.FOSTER_FAMILY,
          resourceId: id,
          before: currentFosterFamily,
          after: newFosterFamily,
        })
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
          if (error.code === PrismaErrorCodes.UNIQUE_CONSTRAINT_FAILED) {
            throw new EmailAlreadyUsedError()
          }
        }

        throw error
      }
    })
  }

  #normalizeUpdate(
    data: DataUpdate,
    currentData: Prisma.FosterFamilyGetPayload<{
      select: {
        availability: true
        isBanned: true
      }
    }>,
  ) {
    // A foster family is either banned or archived, banning takes over.
    if (data.isBanned) {
      data.isArchived = false
    }

    const isBanned = data.isBanned ?? currentData.isBanned

    if (isBanned) {
      data.availability = FosterFamilyAvailability.UNAVAILABLE
      data.availabilityExpirationDate = null
    }

    const availability = data.availability ?? currentData.availability

    if (availability === FosterFamilyAvailability.UNKNOWN) {
      data.availabilityExpirationDate = null
    }

    // The type alone is meaningless. As radio inputs can't be cleared, clear it
    // with the rest of the pre-visit.
    if (
      data.preVisitDate === null &&
      data.preVisitExternalName === null &&
      data.preVisitUserId === null
    ) {
      data.preVisitType = null
    }
  }

  #validateUpdate(
    newData: DataUpdate,
    currentData: Prisma.FosterFamilyGetPayload<{
      select: {
        isBanned: true
        speciesToHost: true
      }
    }>,
  ) {
    // Don't silently lift the ban, it has to be done explicitly.
    if (newData.isArchived && (newData.isBanned ?? currentData.isBanned)) {
      throw new ArchiveBannedFosterFamilyError()
    }

    if (newData.speciesToHost != null && newData.speciesToHost.length === 0) {
      // Allow old foster families (without species to host) to be updated
      // without setting them. But we can't unset them.
      if (currentData.speciesToHost.length > 0) {
        throw new MissingSpeciesToHostError()
      }
    }

    if (newData.availabilityExpirationDate != null) {
      if (
        DateTime.fromJSDate(newData.availabilityExpirationDate) <
        DateTime.now().startOf("day")
      ) {
        throw new InvalidAvailabilityDateError()
      }
    }
  }

  async create(data: DataCreate, currentUser: { id: string }) {
    this.#normalizeCreate(data)
    this.#validateCreate(data)

    try {
      const fosterFamily = await prisma.fosterFamily.create({ data })

      await Activity.create({
        currentUser,
        action: ActivityAction.Enum.CREATE,
        resource: ActivityResource.Enum.FOSTER_FAMILY,
        resourceId: fosterFamily.id,
        after: fosterFamily,
      })

      return fosterFamily.id
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === PrismaErrorCodes.UNIQUE_CONSTRAINT_FAILED) {
          throw new EmailAlreadyUsedError()
        }
      }

      throw error
    }
  }

  #normalizeCreate(data: DataCreate) {
    if (data.availability === FosterFamilyAvailability.UNKNOWN) {
      data.availabilityExpirationDate = null
    }

    // The type alone is meaningless. As radio inputs can't be cleared, clear it
    // with the rest of the pre-visit.
    if (
      data.preVisitDate === null &&
      data.preVisitExternalName === null &&
      data.preVisitUserId === null
    ) {
      data.preVisitType = null
    }
  }

  #validateCreate(data: DataCreate) {
    if (data.speciesToHost.length === 0) {
      throw new MissingSpeciesToHostError()
    }

    if (data.availabilityExpirationDate != null) {
      if (
        DateTime.fromJSDate(data.availabilityExpirationDate) <
        DateTime.now().startOf("day")
      ) {
        throw new InvalidAvailabilityDateError()
      }
    }
  }

  async createFindManyParams(
    searchParams: SearchParamsIO.Infer<typeof FosterFamilySearchParams>,
    { tab = FosterFamilyTab.ALL }: { tab?: FosterFamilyTab } = {},
  ) {
    const where: Prisma.FosterFamilyWhereInput[] = []

    if (tab === FosterFamilyTab.AVAILABLE) {
      where.push({ availability: FosterFamilyAvailability.AVAILABLE })
    }

    if (searchParams.zipCode != null) {
      where.push({ zipCode: { startsWith: searchParams.zipCode } })
    }

    if (searchParams.cities.size > 0) {
      where.push({
        city: {
          in: Array.from(searchParams.cities),
          mode: "insensitive",
        },
      })
    }

    if (searchParams.displayName != null) {
      const hits = await this.getHits(searchParams.displayName)

      where.push({ id: { in: hits.map((hit) => hit.id) } })
    }

    if (searchParams.availability.size > 0) {
      where.push({
        availability: { in: Array.from(searchParams.availability) },
      })
    }

    if (searchParams.emergencies.size > 0) {
      where.push({
        OR: Array.from(searchParams.emergencies).map(
          (emergencies) => FOSTER_FAMILY_EMERGENCIES_WHERE[emergencies],
        ),
      })
    }

    if (searchParams.garden.size > 0) {
      where.push({ garden: { in: Array.from(searchParams.garden) } })
    }

    if (searchParams.housing.size > 0) {
      where.push({
        housing: { in: Array.from(searchParams.housing) },
      })
    }

    // A foster family is either banned or archived, never both.
    if (
      searchParams.banned === FosterFamilyVisibility.ONLY ||
      searchParams.archived === FosterFamilyVisibility.ONLY
    ) {
      const only: Prisma.FosterFamilyWhereInput[] = []

      if (searchParams.banned === FosterFamilyVisibility.ONLY) {
        only.push({ isBanned: true })
      }

      if (searchParams.archived === FosterFamilyVisibility.ONLY) {
        only.push({ isArchived: true })
      }

      where.push({ OR: only })
    } else {
      if (searchParams.banned == null) {
        where.push({ isBanned: false })
      }

      if (searchParams.archived == null) {
        where.push({ isArchived: false })
      }
    }

    if (searchParams.speciesToHost != null) {
      where.push({
        speciesToHost: { has: searchParams.speciesToHost },
      })
    }

    searchParams.speciesAlreadyPresent.forEach((species) => {
      where.push({
        OR: [
          { speciesAlreadyPresent: { has: species } },
          { fosterAnimals: { some: { species } } },
        ],
      })
    })

    if (searchParams.speciesToAvoid.size > 0) {
      where.push({
        NOT: {
          speciesAlreadyPresent: {
            hasSome: Array.from(searchParams.speciesToAvoid),
          },
        },
        fosterAnimals: {
          none: {
            species: { in: Array.from(searchParams.speciesToAvoid) },
          },
        },
      })
    }

    return {
      orderBy: { displayName: "asc" },
      where: { AND: where },
    } satisfies Prisma.FosterFamilyFindManyArgs
  }

  private async getHits(
    displayName: string,
  ): Promise<{ id: string; matchRank: number }[]> {
    return await prisma.$queryRaw`
      WITH
        ranked_foster_families AS (
          SELECT
            id,
            match_sorter_rank (ARRAY["displayName"], ${displayName}) AS "matchRank"
          FROM
            "FosterFamily"
        )
      SELECT
        *
      FROM
        ranked_foster_families
      WHERE
        "matchRank" < 6.7
      ORDER BY
        "matchRank" ASC
    `
  }
}

type DataCreate = {
  address: string
  availability: FosterFamilyAvailability
  availabilityExpirationDate: Date | null
  city: string
  comments: string | null
  displayName: string
  email: string
  emergencies?: boolean
  garden: FosterFamilyGarden
  housing: FosterFamilyHousing
  phone: string
  preVisitDate?: Date | null
  preVisitExternalName?: string | null
  preVisitType?: FosterFamilyPreVisitType | null
  preVisitUserId?: string | null
  speciesAlreadyPresent: Species[]
  speciesToHost: Species[]
  zipCode: string
}

type DataUpdate = {
  address?: string
  availability?: FosterFamilyAvailability
  availabilityExpirationDate?: Date | null
  city?: string
  comments?: string | null
  displayName?: string
  email?: string
  emergencies?: boolean
  garden?: FosterFamilyGarden
  housing?: FosterFamilyHousing
  isArchived?: boolean
  isBanned?: boolean
  phone?: string
  preVisitDate?: Date | null
  preVisitExternalName?: string | null
  preVisitType?: FosterFamilyPreVisitType | null
  preVisitUserId?: string | null
  speciesAlreadyPresent?: Species[]
  speciesToHost?: Species[]
  zipCode?: string
}

const FOSTER_FAMILY_EMERGENCIES_WHERE: Record<
  FosterFamilyEmergencies,
  Prisma.FosterFamilyWhereInput
> = {
  [FosterFamilyEmergencies.YES]: {
    emergencies: true,
  },
  [FosterFamilyEmergencies.NO]: {
    emergencies: false,
  },
}
