import type {
  FosterFamily,
  FosterFamilyAge,
  FosterFamilyAnimal,
  FosterFamilyCare,
  FosterFamilyDuration,
  FosterFamilyGarden,
  FosterFamilyHousing,
  FosterFamilyPreVisitType,
  FosterFamilyTemperament,
  FosterFamilyType,
  Gender,
} from "@animeaux/prisma/server"
import {
  FosterFamilyAnswer,
  FosterFamilyAvailability,
  Prisma,
  ScreeningResult,
  Species,
} from "@animeaux/prisma/server"
import type { SearchParamsIO } from "@animeaux/search-params-io"
import { DateTime } from "luxon"

import { ActivityAction } from "#i/activity/action.js"
import { Activity } from "#i/activity/db.server.js"
import { ActivityResource } from "#i/activity/resource.js"
import { SORTED_SPECIES } from "#i/animals/species.js"
import {
  COMMENTS_ARGS,
  createFirstComment,
  serializeCommentsForActivity,
} from "#i/comments/db.server.js"
import {
  EmailAlreadyUsedError,
  NotFoundError,
  PrismaErrorCodes,
  ReferencedError,
} from "#i/core/errors.server.js"
import { orderByRank } from "#i/core/order-by-rank.js"
import { prisma } from "#i/core/prisma.server.js"
import {
  createAvailabilityWhere,
  FosterFamilyAbsenceDbDelegate,
} from "#i/foster-families/absences/db.server.js"
import type { CatAndDogCount } from "#i/foster-families/capacity.js"
import { CAPACITY_SPECIES } from "#i/foster-families/capacity.js"
import { getYoungChildBirthYears } from "#i/foster-families/children.js"
import { ExclusiveWithoutAnimalError } from "#i/foster-families/exclusivity.server.js"
import type { FosterFamilySearchParams } from "#i/foster-families/search-params.js"
import {
  FosterFamilyEmergencies,
  FosterFamilyTab,
  FosterFamilyVisibility,
} from "#i/foster-families/search-params.js"

export class ArchiveBannedFosterFamilyError extends Error {}
export class MissingSpeciesAlreadyPresentError extends Error {}
export class MissingSpeciesToHostError extends Error {}
export class InvalidAvailabilityDateError extends Error {}

const FAMILY_ANIMAL_SELECT = {
  birthYear: true,
  gender: true,
  isSterilized: true,
  isVaccinated: true,
  screeningFelv: true,
  screeningFiv: true,
  species: true,
} satisfies Prisma.FosterFamilyAnimalSelect

/** Always the same order, so unchanged animals are not seen as changed. */
export const FAMILY_ANIMALS_ARGS = {
  orderBy: [
    { species: "asc" },
    { birthYear: "asc" },
    { gender: "asc" },
    { isSterilized: "asc" },
    { isVaccinated: "asc" },
    { screeningFiv: "asc" },
    { screeningFelv: "asc" },
  ],
  select: FAMILY_ANIMAL_SELECT,
} satisfies Prisma.FosterFamily$familyAnimalsArgs

const INCLUDE_FAMILY_ANIMALS = {
  familyAnimals: FAMILY_ANIMALS_ARGS,
} satisfies Prisma.FosterFamilyInclude

export class FosterFamilyDbDelegate {
  readonly absence = new FosterFamilyAbsenceDbDelegate()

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

  async getCatAndDogCounts(
    fosterFamilyIds: FosterFamily["id"][],
  ): Promise<Map<FosterFamily["id"], CatAndDogCount>> {
    const where = {
      fosterFamilyId: { in: fosterFamilyIds },
      species: { in: CAPACITY_SPECIES },
    }

    const [fostered, owned] = await Promise.all([
      prisma.animal.groupBy({
        by: ["fosterFamilyId"],
        where,
        _count: { _all: true },
      }),

      prisma.fosterFamilyAnimal.groupBy({
        by: ["fosterFamilyId"],
        where,
        _count: { _all: true },
      }),
    ])

    const getCount = (groups: typeof fostered | typeof owned, id: string) =>
      groups.find((group) => group.fosterFamilyId === id)?._count._all ?? 0

    return new Map(
      fosterFamilyIds.map((id) => [
        id,
        { fostered: getCount(fostered, id), owned: getCount(owned, id) },
      ]),
    )
  }

  async delete(
    fosterFamilyId: FosterFamily["id"],
    currentUser: { id: string },
  ) {
    try {
      const fosterFamily = await prisma.fosterFamily.delete({
        where: { id: fosterFamilyId },
        include: { ...INCLUDE_FAMILY_ANIMALS, comments: COMMENTS_ARGS },
      })

      await Activity.create({
        currentUser,
        action: ActivityAction.Enum.DELETE,
        resource: ActivityResource.Enum.FOSTER_FAMILY,
        resourceId: fosterFamilyId,
        before: serializeCommentsForActivity(fosterFamily),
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
        include: INCLUDE_FAMILY_ANIMALS,
      })

      if (currentFosterFamily == null) {
        throw new NotFoundError()
      }

      this.#normalizeUpdate(data, currentFosterFamily)
      this.#validateUpdate(data, currentFosterFamily)

      if (
        data.availability === FosterFamilyAvailability.EXCLUSIVE &&
        currentFosterFamily.availability !== FosterFamilyAvailability.EXCLUSIVE
      ) {
        // Without animals, it would have to be archived right away.
        const fosterAnimalCount = await prisma.animal.count({
          where: { fosterFamilyId: id },
        })

        if (fosterAnimalCount === 0) {
          throw new ExclusiveWithoutAnimalError()
        }
      }

      const { familyAnimals, ...fosterFamilyData } = data

      try {
        const newFosterFamily = await prisma.fosterFamily.update({
          where: { id },
          data: {
            ...fosterFamilyData,
            familyAnimals:
              familyAnimals == null
                ? undefined
                : { deleteMany: {}, create: familyAnimals },
          },
          include: INCLUDE_FAMILY_ANIMALS,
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

  async liftExclusivity(id: FosterFamily["id"], currentUser: { id: string }) {
    const fosterFamily = await prisma.fosterFamily.findUnique({
      where: { id },
      select: { availability: true },
    })

    if (fosterFamily == null) {
      throw new NotFoundError()
    }

    // The page can be outdated, don't make it available by mistake.
    if (fosterFamily.availability !== FosterFamilyAvailability.EXCLUSIVE) {
      return
    }

    await this.update(
      id,
      {
        availability: FosterFamilyAvailability.AVAILABLE,
        availabilityExpirationDate: null,
      },
      currentUser,
    )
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

    if (availability !== FosterFamilyAvailability.EXCLUSIVE) {
      data.exclusivityReason = null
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

    this.#normalizeHousehold(data)
  }

  #normalizeHousehold(data: DataCreate | DataUpdate) {
    if (data.hasChildren != null) {
      data.childrenBirthYears =
        data.hasChildren === FosterFamilyAnswer.YES
          ? [...(data.childrenBirthYears ?? [])].sort((a, b) => a - b)
          : []
    }

    if (data.hasFamilyAnimals != null) {
      data.familyAnimals =
        data.hasFamilyAnimals === FosterFamilyAnswer.YES
          ? (data.familyAnimals ?? []).map((animal) =>
              animal.species === Species.CAT
                ? animal
                : {
                    ...animal,
                    screeningFelv: ScreeningResult.UNKNOWN,
                    screeningFiv: ScreeningResult.UNKNOWN,
                  },
            )
          : []

      // Species can be present without knowing each animal.
      const speciesAlreadyPresent = new Set([
        ...(data.speciesAlreadyPresent ?? []),
        ...data.familyAnimals.map((animal) => animal.species),
      ])

      data.speciesAlreadyPresent =
        data.hasFamilyAnimals === FosterFamilyAnswer.YES
          ? SORTED_SPECIES.filter((species) =>
              speciesAlreadyPresent.has(species),
            )
          : []
    }
  }

  #validateHousehold(data: DataCreate | DataUpdate) {
    if (
      data.hasFamilyAnimals === FosterFamilyAnswer.YES &&
      data.speciesAlreadyPresent?.length === 0
    ) {
      throw new MissingSpeciesAlreadyPresentError()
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

    this.#validateHousehold(newData)
  }

  async create(data: DataCreate, currentUser: { id: string }) {
    this.#normalizeCreate(data)
    this.#validateCreate(data)

    try {
      const fosterFamily = await prisma.fosterFamily.create({
        data: {
          ...data,
          comments: await createFirstComment(
            prisma,
            data.comments,
            currentUser,
          ),
          familyAnimals: { create: data.familyAnimals },
        },
        include: { ...INCLUDE_FAMILY_ANIMALS, comments: COMMENTS_ARGS },
      })

      await Activity.create({
        currentUser,
        action: ActivityAction.Enum.CREATE,
        resource: ActivityResource.Enum.FOSTER_FAMILY,
        resourceId: fosterFamily.id,
        after: serializeCommentsForActivity(fosterFamily),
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

    this.#normalizeHousehold(data)
  }

  #validateCreate(data: DataCreate) {
    // It doesn't host any animal yet.
    if (data.availability === FosterFamilyAvailability.EXCLUSIVE) {
      throw new ExclusiveWithoutAnimalError()
    }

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

    this.#validateHousehold(data)
  }

  async createFindManyParams(
    searchParams: SearchParamsIO.Infer<typeof FosterFamilySearchParams>,
    { tab = FosterFamilyTab.ALL }: { tab?: FosterFamilyTab } = {},
  ) {
    const where: Prisma.FosterFamilyWhereInput[] = []

    if (tab === FosterFamilyTab.AVAILABLE) {
      where.push(createAvailabilityWhere(FosterFamilyAvailability.AVAILABLE))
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
        OR: Array.from(searchParams.availability).map(createAvailabilityWhere),
      })
    }

    if (searchParams.emergencies.size > 0) {
      where.push({
        OR: Array.from(searchParams.emergencies).map(
          (emergencies) => FOSTER_FAMILY_EMERGENCIES_WHERE[emergencies],
        ),
      })
    }

    // The foster family must accept everything that is searched.
    if (searchParams.agesToHost.size > 0) {
      where.push({
        agesToHost: { hasEvery: Array.from(searchParams.agesToHost) },
      })
    }

    if (searchParams.gendersToHost.size > 0) {
      where.push({
        gendersToHost: { hasEvery: Array.from(searchParams.gendersToHost) },
      })
    }

    if (searchParams.temperamentsToHost.size > 0) {
      where.push({
        temperamentsToHost: {
          hasEvery: Array.from(searchParams.temperamentsToHost),
        },
      })
    }

    if (searchParams.careToProvide.size > 0) {
      where.push({
        careToProvide: { hasEvery: Array.from(searchParams.careToProvide) },
      })
    }

    if (searchParams.durationsToHost.size > 0) {
      where.push({
        durationsToHost: {
          hasEvery: Array.from(searchParams.durationsToHost),
        },
      })
    }

    if (searchParams.type.size > 0) {
      where.push({ type: { in: Array.from(searchParams.type) } })
    }

    if (searchParams.hasYoungChildren.size > 0) {
      where.push({
        OR: Array.from(searchParams.hasYoungChildren).map(
          createYoungChildrenWhere,
        ),
      })
    }

    if (searchParams.hasVehicle.size > 0) {
      where.push({
        hasVehicle: { in: Array.from(searchParams.hasVehicle) },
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

function createYoungChildrenWhere(
  answer: FosterFamilyAnswer,
): Prisma.FosterFamilyWhereInput {
  const isYoung = {
    childrenBirthYears: { hasSome: getYoungChildBirthYears() },
  }

  switch (answer) {
    case FosterFamilyAnswer.YES: {
      return isYoung
    }

    case FosterFamilyAnswer.NO: {
      return {
        OR: [
          { hasChildren: FosterFamilyAnswer.NO },
          { childrenBirthYears: { isEmpty: false }, NOT: isYoung },
        ],
      }
    }

    case FosterFamilyAnswer.UNKNOWN: {
      return {
        OR: [
          { hasChildren: FosterFamilyAnswer.UNKNOWN },

          // There are children, but their age is unknown.
          {
            hasChildren: FosterFamilyAnswer.YES,
            childrenBirthYears: { isEmpty: true },
          },
        ],
      }
    }

    default: {
      return answer satisfies never
    }
  }
}

type FamilyAnimalData = Pick<
  FosterFamilyAnimal,
  keyof typeof FAMILY_ANIMAL_SELECT
>

type HouseholdData = {
  agesToHost: FosterFamilyAge[]
  careToProvide: FosterFamilyCare[]
  durationsToHost: FosterFamilyDuration[]
  familyAnimals: FamilyAnimalData[]
  gendersToHost: Gender[]
  hasBalcony: FosterFamilyAnswer
  hasFamilyAnimals: FosterFamilyAnswer
  hasSecuredWindows: FosterFamilyAnswer
  hasSupplyAccess: FosterFamilyAnswer
  hasVehicle: FosterFamilyAnswer
  hasVetAccess: FosterFamilyAnswer
  hasChildren: FosterFamilyAnswer
  surface: number | null
  temperamentsToHost: FosterFamilyTemperament[]
  type: FosterFamilyType
  childrenBirthYears: number[]
}

type DataCreate = HouseholdData & {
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

type DataUpdate = Partial<HouseholdData> & {
  address?: string
  availability?: FosterFamilyAvailability
  availabilityExpirationDate?: Date | null
  city?: string
  displayName?: string
  email?: string
  emergencies?: boolean
  exclusivityReason?: string | null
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
