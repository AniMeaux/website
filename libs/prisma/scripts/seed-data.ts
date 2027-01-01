import { generatePasswordHash } from "@animeaux/password"
import type { Prisma } from "@animeaux/prisma/server"
import {
  ActivityAction,
  ActivityActorType,
  ActivityResource,
  AdoptionOption,
  AnimalDietPrescriber,
  AnimalWeigher,
  ColorPattern,
  ColorShade,
  Diagnosis,
  FosterFamilyAge,
  FosterFamilyAnswer,
  FosterFamilyAvailability,
  FosterFamilyCare,
  FosterFamilyDuration,
  FosterFamilyGarden,
  FosterFamilyHousing,
  FosterFamilyTemperament,
  FosterFamilyType,
  Gender,
  OrganizationType,
  PickUpReason,
  PrismaClient,
  ScreeningResult,
  ShowActivityField,
  ShowActivityTarget,
  ShowExhibitorApplicationDiscoverySource,
  ShowExhibitorApplicationLegalStatus,
  ShowExhibitorApplicationStatus,
  ShowExhibitorCategory,
  ShowExhibitorStatus,
  ShowInvoiceStatus,
  ShowSponsorshipCategory,
  ShowStandZone,
  Species,
  Status,
  UserGroup,
} from "@animeaux/prisma/server"
import { fakerFR as faker } from "@faker-js/faker"
import { DateTime } from "luxon"
import invariant from "tiny-invariant"

import { TABLES_NAME } from "./tables-name.js"

const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]"]

const DEFAULT_PASSWORD = "NotASword1!"

const ACTIVE_ANIMAL_STATUS: Status[] = [
  Status.OPEN_TO_ADOPTION,
  Status.OPEN_TO_RESERVATION,
  Status.RESERVED,
  Status.RETIRED,
  Status.UNAVAILABLE,
]

const NON_ACTIVE_ANIMAL_STATUS: Status[] = Object.values(Status).filter(
  (status) => !ACTIVE_ANIMAL_STATUS.includes(status),
)

console.log("🌱 Seeding data...")

const prisma = new PrismaClient()

await clearDatabase()

const seeds = {
  activities: Promise.resolve().then(seedActivities),
  animals: Promise.resolve().then(seedAnimals),
  breeds: Promise.resolve().then(seedBreeds),
  colors: Promise.resolve().then(seedColors),
  events: Promise.resolve().then(seedEvents),
  fosterFamilies: Promise.resolve().then(seedFosterFamilies),
  organizations: Promise.resolve().then(seedOrganizations),
  pressArticles: Promise.resolve().then(seedPressArticle),
  showAnimations: Promise.resolve().then(seedShowAnimations),
  showDividerTypes: Promise.resolve().then(seedShowDividerTypes),
  showExhibitorApplications: Promise.resolve().then(
    seedShowExhibitorApplications,
  ),
  showExhibitors: Promise.resolve().then(seedShowExhibitors),
  showExhibitorsDogs: Promise.resolve().then(seedShowExhibitorsDogs),
  seedShowExhibitorsInvoices: Promise.resolve().then(seedShowInvoices),
  seedShowStandSizes: Promise.resolve().then(seedShowStandSizes),
  showSponsors: Promise.resolve().then(seedShowSponsors),
  showProviders: Promise.resolve().then(seedShowProviders),
  users: Promise.resolve().then(seedUsers),
}

try {
  await Promise.all(Object.values(seeds))
} finally {
  await prisma.$disconnect()
}

console.log(`🎉 Data is seeded`)

/** The seeds expect an empty database, but migrations can have created data. */
async function clearDatabase() {
  const { DATABASE_URL } = process.env
  invariant(DATABASE_URL, "DATABASE_URL should be defined")

  const { hostname } = new URL(DATABASE_URL)
  invariant(
    LOCAL_HOSTS.includes(hostname),
    `Only a local database can be cleared, got: ${hostname}`,
  )

  await prisma.$executeRawUnsafe(
    `TRUNCATE TABLE ${TABLES_NAME.map((name) => `"${name}"`).join(", ")} CASCADE`,
  )

  console.log(`- 🗑 Database cleared`)
}

async function seedUsers() {
  await prisma.user.create({
    data: {
      email: "admin@animeaux.org",
      displayName: "Admin",
      groups: [UserGroup.ADMIN, UserGroup.ANIMAL_MANAGER, UserGroup.VOLUNTEER],
      isDisabled: false,
      shouldChangePassword: false,
      password: {
        create: { hash: await generatePasswordHash(DEFAULT_PASSWORD) },
      },
    },
  })

  await Promise.all(
    Object.values(UserGroup).map(
      async (group) =>
        await prisma.user.create({
          data: {
            email: faker.internet.email(),
            displayName: faker.person.firstName(),
            groups: [group],
            isDisabled: false,
            shouldChangePassword: false,
            password: {
              create: { hash: await generatePasswordHash(DEFAULT_PASSWORD) },
            },
          },
        }),
    ),
  )

  await Promise.all(
    repeate(
      { min: 5, max: 10 },
      async () =>
        await prisma.user.create({
          data: {
            email: faker.internet.email(),
            displayName: faker.person.firstName(),
            groups: [UserGroup.VOLUNTEER, UserGroup.ANIMAL_MANAGER],
            isDisabled: faker.datatype.boolean(),
            shouldChangePassword: false,
            password: {
              create: { hash: await generatePasswordHash(DEFAULT_PASSWORD) },
            },
          },
        }),
    ),
  )

  const count = await prisma.user.count()
  console.log(`- 👍 ${count} users`)
}

async function seedActivities() {
  await Promise.all([seeds.users, seeds.animals, seeds.fosterFamilies])

  const now = DateTime.now()

  const [users, animals, fosterFamilies] = await Promise.all([
    prisma.user.findMany({ select: { id: true } }),
    prisma.animal.findMany({ select: { id: true } }),
    prisma.fosterFamily.findMany({ select: { id: true } }),
  ])

  await Promise.all(
    repeate({ min: 100, max: 200 }, async () => {
      const actorType = faker.helpers.arrayElement(
        Object.values(ActivityActorType),
      )

      const actorId =
        actorType === ActivityActorType.CRON
          ? `cron-${faker.lorem.slug()}`
          : faker.helpers.arrayElement(users).id

      const action = faker.helpers.arrayElement(Object.values(ActivityAction))

      const resource = faker.helpers.arrayElement(
        Object.values(ActivityResource),
      )

      const resourceId =
        action === ActivityAction.DELETE
          ? faker.string.uuid()
          : resource === ActivityResource.ANIMAL
            ? faker.helpers.arrayElement(animals).id
            : faker.helpers.arrayElement(fosterFamilies).id

      return await prisma.activity.create({
        data: {
          createdAt: faker.date.between({
            from: now.minus({ year: 1 }).toJSDate(),
            to: now.toJSDate(),
          }),

          actorType,
          actorId,
          userIdRef: actorType === ActivityActorType.USER ? actorId : undefined,
          action,
          resource,
          resourceId,

          ...(action === ActivityAction.DELETE
            ? {}
            : resource === ActivityResource.ANIMAL
              ? { animalId: resourceId }
              : { fosterFamilyId: resourceId }),

          ...(action === ActivityAction.CREATE
            ? { after: { id: resourceId } }
            : action === ActivityAction.DELETE
              ? { before: { id: resourceId } }
              : { before: { id: resourceId }, after: { id: resourceId } }),
        },
      })
    }),
  )

  const count = await prisma.activity.count()
  console.log(`- 👍 ${count} activities`)
}

async function seedFosterFamilies() {
  await prisma.fosterFamily.createMany({
    data: repeate({ min: 80, max: 120 }, () => {
      const availability = faker.helpers.arrayElement(
        // Only possible with animals, see `seedExclusiveFosterFamilies`.
        Object.values(FosterFamilyAvailability).filter(
          (availability) => availability !== FosterFamilyAvailability.EXCLUSIVE,
        ),
      )

      return {
        isBanned: faker.datatype.boolean({ probability: 1 / 10 }),
        availability,
        availabilityExpirationDate:
          availability === FosterFamilyAvailability.UNKNOWN
            ? undefined
            : faker.helpers.maybe(() =>
                DateTime.fromJSDate(faker.date.soon({ days: 30 }))
                  .startOf("day")
                  .toJSDate(),
              ),
        displayName: faker.person.fullName(),
        email: faker.internet.email(),
        garden: faker.helpers.arrayElement(Object.values(FosterFamilyGarden)),
        housing: faker.helpers.arrayElement(Object.values(FosterFamilyHousing)),
        phone: faker.phone.number(),
        speciesToHost: faker.helpers.maybe(() =>
          faker.helpers.arrayElements(Object.values(Species)),
        ),
        address: faker.location.streetAddress(),
        city: faker.location.city(),
        zipCode: faker.location.zipCode(),
        ...createHousehold(),
      }
    }),
  })

  await seedFosterFamilyAnimals()
  await seedFosterFamilyAbsences()

  const count = await prisma.fosterFamily.count()
  console.log(`- 👍 ${count} foster families`)
}

function createHousehold() {
  const answers = Object.values(FosterFamilyAnswer)
  const hasChildren = faker.helpers.arrayElement(answers)
  const currentYear = DateTime.now().year

  return {
    agesToHost: faker.helpers.arrayElements(Object.values(FosterFamilyAge)),
    careToProvide: faker.helpers.arrayElements(Object.values(FosterFamilyCare)),
    durationsToHost: faker.helpers.arrayElements(
      Object.values(FosterFamilyDuration),
    ),
    gendersToHost: faker.helpers.arrayElements(Object.values(Gender)),
    hasBalcony: faker.helpers.arrayElement(answers),
    hasSecuredWindows: faker.helpers.arrayElement(answers),
    hasSupplyAccess: faker.helpers.arrayElement(answers),
    hasVehicle: faker.helpers.arrayElement(answers),
    hasVetAccess: faker.helpers.arrayElement(answers),
    hasChildren,
    surface: faker.helpers.maybe(() => faker.number.int({ min: 20, max: 200 })),
    temperamentsToHost: faker.helpers.arrayElements(
      Object.values(FosterFamilyTemperament),
    ),
    type: faker.helpers.arrayElement(Object.values(FosterFamilyType)),
    childrenBirthYears:
      hasChildren === FosterFamilyAnswer.YES
        ? repeate({ min: 1, max: 3 }, () =>
            faker.number.int({ min: currentYear - 17, max: currentYear }),
          ).sort((a, b) => a - b)
        : [],
  }
}

async function seedFosterFamilyAbsences() {
  const fosterFamilies = await prisma.fosterFamily.findMany({
    select: { id: true },
  })

  const today = DateTime.utc().startOf("day")

  await prisma.fosterFamilyAbsence.createMany({
    data: faker.helpers
      .arrayElements(fosterFamilies, Math.ceil(fosterFamilies.length / 3))
      .map(({ id }) => {
        const startDate = today.plus({
          days: faker.number.int({ min: -5, max: 30 }),
        })

        return {
          fosterFamilyId: id,
          startDate: startDate.toJSDate(),
          endDate: startDate
            .plus({ days: faker.number.int({ min: 0, max: 20 }) })
            .toJSDate(),
        }
      }),
  })

  const count = await prisma.fosterFamilyAbsence.count()
  console.log(`- 👍 ${count} foster family absences`)
}

async function seedFosterFamilyAnimals() {
  const fosterFamilies = await prisma.fosterFamily.findMany({
    select: { id: true },
  })

  await Promise.all(
    fosterFamilies.map(async ({ id }) => {
      const hasFamilyAnimals = faker.helpers.arrayElement(
        Object.values(FosterFamilyAnswer),
      )

      const animals =
        hasFamilyAnimals === FosterFamilyAnswer.YES
          ? repeate({ min: 0, max: 5 }, () => ({
              birthYear: faker.helpers.maybe(() =>
                faker.number.int({ min: 2010, max: DateTime.now().year }),
              ),
              gender: faker.helpers.arrayElement(Object.values(Gender)),
              isSterilized: faker.helpers.arrayElement(
                Object.values(FosterFamilyAnswer),
              ),
              isVaccinated: faker.helpers.arrayElement(
                Object.values(FosterFamilyAnswer),
              ),
              species: faker.helpers.arrayElement([Species.CAT, Species.DOG]),
            }))
          : []

      await prisma.fosterFamily.update({
        where: { id },
        data: {
          hasFamilyAnimals,
          familyAnimals: { create: animals },
          speciesAlreadyPresent:
            hasFamilyAnimals === FosterFamilyAnswer.YES
              ? Array.from(
                  new Set([
                    // Not every animal is known.
                    faker.helpers.arrayElement(Object.values(Species)),
                    ...animals.map((animal) => animal.species),
                  ]),
                )
              : [],
        },
      })
    }),
  )
}

async function seedBreeds() {
  await prisma.breed.createMany({
    data: [
      { species: Species.CAT, name: "Bengal" },
      { species: Species.CAT, name: "Chartreux" },
      { species: Species.CAT, name: "Européen" },
      { species: Species.CAT, name: "Maine Coon" },
      { species: Species.CAT, name: "Norvégien" },
      { species: Species.CAT, name: "Persan" },
      { species: Species.CAT, name: "Siamois" },
      { species: Species.DOG, name: "American Bully" },
      { species: Species.DOG, name: "Beagle" },
      { species: Species.DOG, name: "Beauceron" },
      { species: Species.DOG, name: "Berger Allemand" },
      { species: Species.DOG, name: "Berger Australien" },
      { species: Species.DOG, name: "Berger Serbe" },
      { species: Species.DOG, name: "Bichon" },
      { species: Species.DOG, name: "Border Collie" },
      { species: Species.DOG, name: "Bouledogue Américain" },
      { species: Species.DOG, name: "Bouledogue Français" },
      { species: Species.DOG, name: "Boxer" },
      { species: Species.DOG, name: "Braque Allemand" },
      { species: Species.DOG, name: "Bulldog Anglais" },
      { species: Species.DOG, name: "Cairn Terrier" },
      { species: Species.DOG, name: "Cane Corso" },
      { species: Species.DOG, name: "Caniche" },
      { species: Species.DOG, name: "Carlin" },
      { species: Species.DOG, name: "Cavalier King Charles" },
      { species: Species.DOG, name: "Chihuahua" },
      { species: Species.DOG, name: "Chow-Chow" },
      { species: Species.DOG, name: "Cocker" },
      { species: Species.DOG, name: "Croisé" },
      { species: Species.DOG, name: "Dalmatien" },
      { species: Species.DOG, name: "Dogue Argentin" },
      { species: Species.DOG, name: "Épagneul Breton" },
      { species: Species.DOG, name: "Golden Retriever" },
      { species: Species.DOG, name: "Griffon" },
      { species: Species.DOG, name: "Husky" },
      { species: Species.DOG, name: "Jack Russel" },
      { species: Species.DOG, name: "Labrador" },
      { species: Species.DOG, name: "Malinois" },
      { species: Species.DOG, name: "Pékinois" },
      { species: Species.DOG, name: "Pinscher" },
      { species: Species.DOG, name: "Rottweiler" },
      { species: Species.DOG, name: "Setter Irlandais" },
      { species: Species.DOG, name: "Shiba Inu" },
      { species: Species.DOG, name: "Shih Tzu" },
      { species: Species.DOG, name: "Staff" },
      { species: Species.DOG, name: "Teckel" },
      { species: Species.DOG, name: "Typé staff" },
      { species: Species.DOG, name: "Yorkshire" },
      { species: Species.RODENT, name: "Cochon d’Inde" },
      { species: Species.RODENT, name: "Hamster" },
      { species: Species.RODENT, name: "Lapin" },
      { species: Species.RODENT, name: "Rat" },
    ],
  })

  const count = await prisma.breed.count()
  console.log(`- 👍 ${count} breeds`)
}

async function seedColors() {
  await prisma.color.createMany({
    data: [
      {
        name: "Beige",
        pattern: ColorPattern.SOLID,
        mainShade: ColorShade.BEIGE,
      },
      {
        name: "Blanc",
        pattern: ColorPattern.SOLID,
        mainShade: ColorShade.WHITE,
      },
      {
        name: "Bleu",
        pattern: ColorPattern.SOLID,
        mainShade: ColorShade.BLUE,
      },
      {
        name: "Bleu merle",
        pattern: ColorPattern.MERLE,
        mainShade: ColorShade.BLUE,
        markShade: ColorShade.BLACK,
      },
      {
        name: "Bringé",
        pattern: ColorPattern.BRINDLE,
        mainShade: ColorShade.FAWN,
        markShade: ColorShade.BLACK,
      },
      {
        name: "Chocolat",
        pattern: ColorPattern.SOLID,
        mainShade: ColorShade.CHOCOLATE,
      },
      {
        name: "Crème",
        pattern: ColorPattern.SOLID,
        mainShade: ColorShade.CREAM,
      },
      {
        name: "Ecaille de tortue",
        pattern: ColorPattern.TORTOISESHELL,
        mainShade: ColorShade.BLACK,
        markShade: ColorShade.RED,
      },
      {
        name: "Fauve",
        pattern: ColorPattern.SOLID,
        mainShade: ColorShade.FAWN,
      },
      {
        name: "Fauve et noir",
        pattern: ColorPattern.BICOLOR,
        mainShade: ColorShade.FAWN,
        markShade: ColorShade.BLACK,
      },
      {
        name: "Gris",
        pattern: ColorPattern.SOLID,
        mainShade: ColorShade.GREY,
      },
      {
        name: "Gris et blanc",
        pattern: ColorPattern.WITH_WHITE,
        mainShade: ColorShade.GREY,
        markShade: ColorShade.WHITE,
      },
      {
        name: "Marron",
        pattern: ColorPattern.SOLID,
        mainShade: ColorShade.BROWN,
      },
      {
        name: "Marron et blanc",
        pattern: ColorPattern.WITH_WHITE,
        mainShade: ColorShade.BROWN,
        markShade: ColorShade.WHITE,
      },
      {
        name: "Noir",
        pattern: ColorPattern.SOLID,
        mainShade: ColorShade.BLACK,
      },
      {
        name: "Noir et blanc",
        pattern: ColorPattern.WITH_WHITE,
        mainShade: ColorShade.BLACK,
        markShade: ColorShade.WHITE,
      },
      {
        name: "Roux",
        pattern: ColorPattern.SOLID,
        mainShade: ColorShade.RED,
      },
      {
        name: "Roux et blanc",
        pattern: ColorPattern.WITH_WHITE,
        mainShade: ColorShade.RED,
        markShade: ColorShade.WHITE,
      },
      {
        name: "Tigré brun",
        pattern: ColorPattern.TABBY,
        mainShade: ColorShade.BROWN,
        markShade: ColorShade.BLACK,
      },
      {
        name: "Tigré brun et blanc",
        pattern: ColorPattern.TABBY_WITH_WHITE,
        mainShade: ColorShade.BROWN,
        markShade: ColorShade.BLACK,
      },
      {
        name: "Tigré gris",
        pattern: ColorPattern.TABBY,
        mainShade: ColorShade.GREY,
        markShade: ColorShade.BLACK,
      },
      {
        name: "Tigré roux",
        pattern: ColorPattern.TABBY,
        mainShade: ColorShade.RED,
        markShade: ColorShade.BROWN,
      },
      {
        name: "Tricolore",
        pattern: ColorPattern.TRICOLOR,
        mainShade: ColorShade.RED,
        markShade: ColorShade.BLACK,
      },
      {
        name: "Typé siamois",
        pattern: ColorPattern.COLORPOINT,
        mainShade: ColorShade.CREAM,
        markShade: ColorShade.CHOCOLATE,
      },
      {
        name: "Crème et blanc",
        pattern: ColorPattern.WITH_WHITE,
        mainShade: ColorShade.CREAM,
        markShade: ColorShade.WHITE,
      },
      {
        name: "Ecaille de tortue diluée",
        pattern: ColorPattern.TORTOISESHELL,
        mainShade: ColorShade.BLUE,
        markShade: ColorShade.CREAM,
      },
      {
        name: "Tigré gris et blanc",
        pattern: ColorPattern.TABBY_WITH_WHITE,
        mainShade: ColorShade.GREY,
        markShade: ColorShade.BLACK,
      },
      {
        name: "Tigré roux et blanc",
        pattern: ColorPattern.TABBY_WITH_WHITE,
        mainShade: ColorShade.RED,
        markShade: ColorShade.BROWN,
      },
      {
        name: "Tricolore dilué",
        pattern: ColorPattern.TRICOLOR,
        mainShade: ColorShade.CREAM,
        markShade: ColorShade.BLUE,
      },
      {
        name: "Beige et blanc",
        pattern: ColorPattern.WITH_WHITE,
        mainShade: ColorShade.BEIGE,
        markShade: ColorShade.WHITE,
      },
      {
        name: "Fauve charbonné",
        pattern: ColorPattern.CHARCOAL,
        mainShade: ColorShade.FAWN,
        markShade: ColorShade.BLACK,
      },
      {
        name: "Noir et feu",
        pattern: ColorPattern.BICOLOR,
        mainShade: ColorShade.BLACK,
        markShade: ColorShade.TAN,
      },
      {
        name: "Sable",
        pattern: ColorPattern.SOLID,
        mainShade: ColorShade.SAND,
      },
      {
        name: "Tan",
        pattern: ColorPattern.SOLID,
        mainShade: ColorShade.TAN,
      },
      {
        name: "Tigré tricolore",
        pattern: ColorPattern.TABBY_TRICOLOR,
        mainShade: ColorShade.RED,
        markShade: ColorShade.BLACK,
      },
    ],
  })

  const count = await prisma.color.count()
  console.log(`- 👍 ${count} colors`)
}

async function seedEvents() {
  const now = DateTime.now()

  await Promise.all([
    prisma.event.createMany({
      data: repeate({ min: 10, max: 20 }, () =>
        createEventInput({
          minStartDate: now.minus({ year: 1 }).toJSDate(),
          maxStartDate: now.toJSDate(),
        }),
      ),
    }),

    prisma.event.createMany({
      data: repeate({ min: 10, max: 20 }, () =>
        createEventInput({
          minStartDate: now.toJSDate(),
          maxStartDate: now.plus({ year: 1 }).toJSDate(),
        }),
      ),
    }),
  ])

  const count = await prisma.event.count()
  console.log(`- 👍 ${count} events`)
}

function createEventInput({
  minStartDate,
  maxStartDate,
}: {
  minStartDate: Date
  maxStartDate: Date
}): Prisma.EventCreateManyInput {
  const startDate = faker.date.between({
    from: minStartDate,
    to: maxStartDate,
  })

  return {
    title: faker.commerce.productName(),
    location: faker.location.streetAddress(true),
    url: faker.helpers.maybe(() => faker.internet.url()),
    description: faker.commerce.productDescription(),
    startDate,
    endDate: faker.date.between({
      from: startDate,
      to: DateTime.fromJSDate(startDate).plus({ days: 3 }).toJSDate(),
    }),
    isFullDay: faker.datatype.boolean(),
    image: faker.string.uuid(),
    isVisible: faker.datatype.boolean(),
  }
}

async function seedExclusiveFosterFamilies() {
  const fosterFamilies = await prisma.fosterFamily.findMany({
    where: { isBanned: false, fosterAnimals: { some: {} } },
    select: { id: true },
  })

  await prisma.fosterFamily.updateMany({
    where: {
      id: {
        in: faker.helpers
          .arrayElements(fosterFamilies, Math.ceil(fosterFamilies.length / 5))
          .map(({ id }) => id),
      },
    },
    data: {
      availability: FosterFamilyAvailability.EXCLUSIVE,
      exclusivityReason: faker.lorem.sentence(),
    },
  })
}

async function seedAnimals() {
  await Promise.all([
    seeds.users,
    seeds.breeds,
    seeds.colors,
    seeds.fosterFamilies,
  ])

  const [managers, breeds, colors, fosterFamilies] = await Promise.all([
    prisma.user.findMany({
      where: { isDisabled: false, groups: { has: UserGroup.ANIMAL_MANAGER } },
      select: { id: true },
    }),
    prisma.breed.findMany({ select: { id: true, species: true } }),
    prisma.color.findMany({ select: { id: true } }),
    prisma.fosterFamily.findMany({ select: { id: true } }),
  ])

  const breedsBySpecies = breeds.reduce<Record<Species, string[]>>(
    (breedsBySpecies, breed) => {
      breedsBySpecies[breed.species].push(breed.id)
      return breedsBySpecies
    },
    {
      [Species.BIRD]: [],
      [Species.CAT]: [],
      [Species.DOG]: [],
      [Species.REPTILE]: [],
      [Species.RODENT]: [],
    },
  )

  await Promise.all([
    prisma.animal.createMany({
      data: repeate({ min: 10, max: 50 }, () =>
        createAnimalInput({
          possibleStatus: ACTIVE_ANIMAL_STATUS,
          breedsBySpecies,
          colors,
          managers,
          fosterFamilies,
        }),
      ),
    }),

    prisma.animal.createMany({
      data: repeate({ min: 100, max: 200 }, () =>
        createAnimalInput({
          possibleStatus: NON_ACTIVE_ANIMAL_STATUS,
          breedsBySpecies,
          colors,
          managers,
          fosterFamilies,
        }),
      ),
    }),
  ])

  await seedAnimalDiets()
  await seedAnimalWeighings()
  await seedComments()

  await seedExclusiveFosterFamilies()

  const count = await prisma.animal.count()
  console.log(`- 👍 ${count} animals`)
}

async function seedOrganizations() {
  await prisma.organization.createMany({
    data: Object.values(OrganizationType).flatMap((type) =>
      repeate({ min: 2, max: 5 }, () => ({
        address: faker.location.streetAddress(),
        city: faker.location.city(),
        email: faker.internet.email(),
        name: faker.company.name(),
        phone: faker.phone.number(),
        type,
        zipCode: faker.location.zipCode(),
      })),
    ),
  })

  const count = await prisma.organization.count()
  console.log(`- 👍 ${count} organizations`)
}

async function seedAnimalDiets() {
  const animals = await prisma.animal.findMany({ select: { id: true } })

  await prisma.animalDiet.createMany({
    // Not every animal has an answer.
    data: faker.helpers
      .arrayElements(animals, Math.floor(animals.length / 2))
      .map(({ id }) => {
        if (faker.datatype.boolean()) {
          return { animalId: id, isSpecific: false }
        }

        return {
          animalId: id,
          isSpecific: true,
          endDate: faker.helpers.maybe(() =>
            DateTime.fromJSDate(faker.date.soon({ days: 60 }))
              .startOf("day")
              .toJSDate(),
          ),
          food: faker.lorem.words({ min: 1, max: 4 }),
          prescribedBy: faker.helpers.maybe(() =>
            faker.helpers.arrayElement(Object.values(AnimalDietPrescriber)),
          ),
          quantity: faker.helpers.maybe(
            () => `${faker.number.int({ min: 40, max: 400 })} g par jour`,
          ),
          reason: faker.helpers.maybe(() => faker.lorem.sentence()),
          startDate: faker.helpers.maybe(() =>
            DateTime.fromJSDate(faker.date.recent({ days: 60 }))
              .startOf("day")
              .toJSDate(),
          ),
        }
      }),
  })

  const count = await prisma.animalDiet.count()
  console.log(`- 👍 ${count} animal diets`)
}

async function seedAnimalWeighings() {
  const animals = await prisma.animal.findMany({ select: { id: true } })

  await prisma.animalWeighing.createMany({
    // Not every animal has been weighed.
    data: faker.helpers
      .arrayElements(animals, Math.floor(animals.length / 2))
      .flatMap(({ id }) => {
        const weightInGrams = faker.number.int({ min: 1_000, max: 8_000 })

        const count = faker.number.int({ min: 1, max: 8 })

        return Array.from({ length: count }, (_, index) => ({
          animalId: id,
          date: DateTime.now()
            .startOf("day")
            .minus({ weeks: index * 2 })
            .toJSDate(),
          weighedBy: faker.helpers.maybe(() =>
            faker.helpers.arrayElement(Object.values(AnimalWeigher)),
          ),
          weightInGrams: Math.round(
            weightInGrams * faker.number.float({ min: 0.9, max: 1.1 }),
          ),
        }))
      }),
  })

  const count = await prisma.animalWeighing.count()
  console.log(`- 👍 ${count} animal weighings`)
}

async function seedComments() {
  const [animals, fosterFamilies, users] = await Promise.all([
    prisma.animal.findMany({ select: { id: true } }),
    prisma.fosterFamily.findMany({ select: { id: true } }),
    prisma.user.findMany({ select: { id: true } }),
  ])

  await prisma.comment.createMany({
    data: [
      ...animals.map(({ id }) => ({ animalId: id })),
      ...fosterFamilies.map(({ id }) => ({ fosterFamilyId: id })),
    ].flatMap((resource) =>
      repeate({ min: 0, max: 3 }, () => {
        const author = faker.helpers.maybe(() =>
          faker.helpers.arrayElement(users),
        )

        return {
          ...resource,
          authorId: author?.id,
          effectiveDate: author == null ? null : faker.date.past(),
          text: faker.lorem.lines(),
        }
      }),
    ),
  })

  const count = await prisma.comment.count()
  console.log(`- 👍 ${count} comments`)
}

function createAnimalInput({
  possibleStatus,
  breedsBySpecies,
  colors,
  managers,
  fosterFamilies,
}: {
  possibleStatus: Status[]
  breedsBySpecies: Record<Species, string[]>
  colors: { id: string }[]
  managers: { id: string }[]
  fosterFamilies: { id: string }[]
}): Prisma.AnimalCreateManyInput {
  const birthdate = DateTime.fromJSDate(faker.date.past({ years: 20 }))
    .startOf("day")
    .toJSDate()
  const species = faker.helpers.arrayElement(Object.values(Species))
  const breeds = breedsBySpecies[species]
  const status = faker.helpers.arrayElement(possibleStatus)
  const pickUpDate = DateTime.fromJSDate(
    faker.date.between({ from: birthdate, to: DateTime.now().toJSDate() }),
  )
    .startOf("day")
    .toJSDate()

  const isSterilized = faker.datatype.boolean()
  const isSterilizationDateUnknown = isSterilized && faker.datatype.boolean()

  const maybePastDate = () =>
    faker.helpers.maybe(() =>
      DateTime.fromJSDate(faker.date.recent({ days: 90 }))
        .startOf("day")
        .toJSDate(),
    )

  const lastDewormingDate = maybePastDate()
  const lastFleaTreatmentDate = maybePastDate()

  const nextVaccinationDate = faker.helpers.maybe(() =>
    DateTime.fromJSDate(faker.date.soon({ days: 30 }))
      .startOf("day")
      .toJSDate(),
  )

  return {
    adoptionDate:
      status === Status.ADOPTED
        ? DateTime.fromJSDate(
            faker.date.between({
              from: pickUpDate,
              to: DateTime.now().toJSDate(),
            }),
          )
            .startOf("day")
            .toJSDate()
        : null,
    adoptionOption:
      status === Status.ADOPTED
        ? faker.helpers.arrayElement(Object.values(AdoptionOption))
        : null,
    alias: faker.helpers.maybe(() =>
      faker.helpers.arrayElement(Object.values(AnimalWeigher)),
    ),
    avatar: faker.string.uuid(),
    birthdate,
    breedId: breeds.length > 0 ? faker.helpers.arrayElement(breeds) : null,
    colorId: faker.helpers.maybe(() => faker.helpers.arrayElement(colors).id),
    description: faker.helpers.maybe(() =>
      faker.lorem.paragraphs(faker.number.int({ min: 1, max: 5 }), "\n\n"),
    ),
    diagnosis:
      species === Species.DOG
        ? faker.helpers.arrayElement(Object.values(Diagnosis))
        : undefined,
    fosterFamilyId: ACTIVE_ANIMAL_STATUS.includes(status)
      ? faker.helpers.arrayElement(fosterFamilies).id
      : null,
    gender: faker.helpers.arrayElement(Object.values(Gender)),
    iCadNumber: faker.helpers.maybe(() => faker.string.numeric(15)),
    isOkCats: nullableBoolean(),
    isOkChildren: nullableBoolean(),
    isOkDogs: nullableBoolean(),
    isSterilizationDateUnknown,
    isSterilizationMandatory: isSterilized || faker.datatype.boolean(),
    isSterilized,
    isVaccinationMandatory:
      nextVaccinationDate != null || faker.datatype.boolean(),
    lastDewormingDate,
    lastDewormingProduct:
      lastDewormingDate != null ? faker.commerce.productName() : null,
    lastFleaTreatmentDate,
    lastFleaTreatmentProduct:
      lastFleaTreatmentDate != null ? faker.commerce.productName() : null,
    lastVaccinationDate: maybePastDate(),
    managerId: faker.helpers.maybe(
      () => faker.helpers.arrayElement(managers).id,
      { probability: 3 / 4 },
    ),
    name: faker.person.firstName(),
    nextVaccinationDate,
    pickUpDate,
    pickUpLocation: faker.helpers.maybe(() => faker.location.city()),
    pickUpReason: faker.helpers.arrayElement(Object.values(PickUpReason)),
    pictures: faker.helpers.maybe(() =>
      repeate({ min: 1, max: 5 }, () => faker.string.uuid()),
    ),
    screeningFiv:
      species === Species.CAT
        ? faker.helpers.arrayElement(Object.values(ScreeningResult))
        : undefined,
    screeningFelv:
      species === Species.CAT
        ? faker.helpers.arrayElement(Object.values(ScreeningResult))
        : undefined,
    species,
    status,
    sterilizationDate:
      isSterilized && !isSterilizationDateUnknown ? maybePastDate() : null,
  }
}

async function seedPressArticle() {
  await prisma.pressArticle.createMany({
    data: repeate({ min: 10, max: 20 }, () => ({
      image: faker.helpers.maybe(() =>
        faker.image.url({ width: 640, height: 480 }),
      ),
      publicationDate: DateTime.fromJSDate(faker.date.past({ years: 5 }))
        .startOf("day")
        .toJSDate(),
      publisherName: faker.internet.domainName(),
      title: faker.lorem
        .sentence(faker.number.int({ min: 3, max: 6 }))
        .replace(".", ""),
      url: faker.internet.url(),
    })),
  })

  const count = await prisma.pressArticle.count()
  console.log(`- 👍 ${count} press articles`)
}

async function seedShowProviders() {
  await prisma.showProvider.createMany({
    data: repeate({ min: 5, max: 10 }, () => ({
      isVisible: faker.datatype.boolean({ probability: 9 / 10 }),
      logoPath: faker.string.uuid(),
      name: faker.company.name(),
      url: faker.internet.url(),
    })),
  })

  const count = await prisma.showProvider.count()
  console.log(`- 👍 ${count} show providers`)
}

async function seedShowStandSizes() {
  await prisma.showStandSize.createMany({
    data: [
      {
        label: "6 m² (3x2)",
        area: 6,
        maxBraceletCount: 4,
        maxCount: 54,
        maxDividerCount: 2,
        maxPeopleCount: 2,
        maxTableCount: 2,
        priceForAssociations: 0,
        priceForServices: 45,
        priceForShops: 65,
      },
      {
        label: "9 m² (3x3)",
        area: 9,
        maxBraceletCount: 4,
        maxCount: 13,
        maxDividerCount: 2,
        maxPeopleCount: 2,
        maxTableCount: 3,
        priceForAssociations: 0,
        priceForServices: 60,
        priceForShops: 95,
      },
      {
        label: "12 m² (4x3)",
        area: 12,
        maxBraceletCount: 6,
        maxCount: 2,
        maxDividerCount: 4,
        maxPeopleCount: 4,
        maxTableCount: 3,
        priceForShops: 135,
      },
      {
        label: "12 m² (6x2)",
        area: 12,
        maxBraceletCount: 6,
        maxCount: 2,
        maxDividerCount: 4,
        maxPeopleCount: 4,
        maxTableCount: 3,
        isVisible: false,
        priceForShops: 135,
      },
      {
        label: "18 m² (6x3)",
        area: 18,
        maxBraceletCount: 6,
        maxCount: 5,
        maxDividerCount: 4,
        maxPeopleCount: 4,
        maxTableCount: 6,
        priceForShops: 200,
      },
      {
        label: "36 m² (6x6)",
        area: 36,
        maxBraceletCount: 8,
        maxCount: 3,
        maxDividerCount: 6,
        maxPeopleCount: 6,
        maxTableCount: 12,
        priceForShops: 400,
      },
      {
        label: "72 m² (12x6)",
        area: 72,
        maxBraceletCount: 15,
        maxCount: 1,
        maxDividerCount: 10,
        maxPeopleCount: 10,
        maxTableCount: 24,
        isVisible: false,
        priceForShops: 500,
      },
    ],
  })

  const count = await prisma.showStandSize.count()
  console.log(`- 👍 ${count} show stand sizes`)
}

async function seedShowDividerTypes() {
  await prisma.showDividerType.createMany({
    data: [
      {
        label: "Panneau plein en tissus noir",
        maxCount: 50,
      },
      {
        label: "Grille",
        maxCount: 50,
      },
      {
        label: "Panneau plein en bois",
        maxCount: 50,
      },
    ],
  })

  const count = await prisma.showDividerType.count()
  console.log(`- 👍 ${count} show divider types`)
}

async function seedShowExhibitorApplications() {
  await seeds.seedShowStandSizes

  const standSizes = await prisma.showStandSize.findMany({
    where: { isVisible: true },
    select: {
      id: true,
      priceForAssociations: true,
      priceForServices: true,
      priceForShops: true,
    },
  })

  const categoryStandSizes: Record<ShowExhibitorCategory, typeof standSizes> = {
    [ShowExhibitorCategory.ASSOCIATION]: standSizes.filter(
      (standSize) => standSize.priceForAssociations != null,
    ),
    [ShowExhibitorCategory.SERVICE]: standSizes.filter(
      (standSize) => standSize.priceForServices != null,
    ),
    [ShowExhibitorCategory.SHOP]: standSizes.filter(
      (standSize) => standSize.priceForShops != null,
    ),
  }

  const now = DateTime.now()

  await prisma.showExhibitorApplication.createMany({
    data: repeate({ min: 100, max: 120 }, () => {
      const status = faker.helpers.arrayElement(
        Object.values(ShowExhibitorApplicationStatus),
      )

      const legalStatus = faker.helpers.arrayElement(
        Object.values(ShowExhibitorApplicationLegalStatus),
      )

      const discoverySource = faker.helpers.arrayElement(
        Object.values(ShowExhibitorApplicationDiscoverySource),
      )

      const activityFields = faker.helpers.arrayElements(
        Object.values(ShowActivityField),
        { min: 1, max: 3 },
      )

      const category = getExhibitorCategory({ legalStatus, activityFields })

      return {
        createdAt: faker.date.between({
          from: now.minus({ year: 1 }).toJSDate(),
          to: now.toJSDate(),
        }),

        status,
        refusalMessage:
          status === ShowExhibitorApplicationStatus.REFUSED
            ? faker.lorem.paragraph()
            : undefined,

        contactLastname: faker.person.lastName(),
        contactFirstname: faker.person.firstName(),
        contactEmail: faker.internet.email(),
        contactPhone: faker.phone.number(),

        structureName: faker.company.name(),
        structureUrl: faker.internet.url(),
        structureLegalStatus: legalStatus,
        structureLegalStatusOther:
          legalStatus == ShowExhibitorApplicationLegalStatus.OTHER
            ? faker.lorem.word()
            : undefined,
        structureSiret: faker.string.numeric({ length: 14 }),
        structureActivityDescription: faker.lorem
          .paragraph(faker.number.int({ min: 1, max: 5 }))
          .substring(0, 300),
        structureActivityTargets: faker.helpers.arrayElements(
          Object.values(ShowActivityTarget),
          { min: 1, max: 3 },
        ),
        structureActivityFields: activityFields,
        structureAddress: faker.location.streetAddress(),
        structureZipCode: faker.location.zipCode(),
        structureCity: faker.location.city(),
        structureCountry: faker.location.country(),
        structureLogoPath: faker.string.uuid(),

        desiredStandSizeId: faker.helpers.arrayElement(
          categoryStandSizes[category],
        ).id,

        proposalForOnStageEntertainment: faker.helpers.maybe(
          () => faker.lorem.paragraph().substring(0, 500),
          { probability: 1 / 10 },
        ),

        sponsorshipCategory: faker.helpers.maybe(
          () =>
            faker.helpers.arrayElement(Object.values(ShowSponsorshipCategory)),
          { probability: 1 / 6 },
        ),

        motivation: faker.lorem
          .paragraphs(faker.number.int({ min: 1, max: 5 }), "\n\n")
          .substring(0, 1000),

        discoverySource,
        discoverySourceOther:
          discoverySource === ShowExhibitorApplicationDiscoverySource.OTHER
            ? faker.lorem.word()
            : undefined,

        comments: faker.helpers.maybe(
          () => faker.lorem.paragraph().substring(0, 500),
          { probability: 1 / 5 },
        ),
      }
    }),
  })

  const count = await prisma.showExhibitorApplication.count()
  console.log(`- 👍 ${count} show exhibitor applications`)
}

async function seedShowExhibitors() {
  await seeds.showExhibitorApplications

  const applications = await prisma.showExhibitorApplication.findMany({
    where: { status: ShowExhibitorApplicationStatus.VALIDATED },
    select: {
      id: true,
      structureName: true,
      structureUrl: true,
      structureActivityTargets: true,
      structureActivityFields: true,
      structureLegalStatus: true,
      structureLogoPath: true,
      structureAddress: true,
      structureCity: true,
      structureCountry: true,
      structureZipCode: true,
      desiredStandSize: { select: { id: true } },
    },
  })

  await Promise.all(
    applications.map((application) => {
      const publicProfileStatus = faker.helpers.arrayElement(
        Object.values(ShowExhibitorStatus),
      )

      const descriptionStatus = faker.helpers.arrayElement(
        Object.values(ShowExhibitorStatus),
      )

      const onStandAnimationsStatus = faker.helpers.arrayElement(
        Object.values(ShowExhibitorStatus),
      )

      const documentStatus = faker.helpers.arrayElement(
        Object.values(ShowExhibitorStatus),
      )

      const dogsConfigurationStatus = faker.helpers.arrayElement(
        Object.values(ShowExhibitorStatus),
      )

      const standConfigurationStatus = faker.helpers.arrayElement(
        Object.values(ShowExhibitorStatus),
      )

      const perksStatus = faker.helpers.arrayElement(
        Object.values(ShowExhibitorStatus),
      )

      return prisma.showExhibitor.create({
        data: {
          isVisible: faker.datatype.boolean({ probability: 9 / 10 }),
          applicationId: application.id,

          // -- Billing --------------------------------------------------------

          billingAddress: application.structureAddress,
          billingCity: application.structureCity,
          billingZipCode: application.structureZipCode,
          billingCountry: application.structureCountry,

          // -- Profile --------------------------------------------------------

          name: application.structureName,

          category: getExhibitorCategory({
            legalStatus: application.structureLegalStatus,
            activityFields: application.structureActivityFields,
          }),

          publicProfileStatus,
          publicProfileStatusMessage:
            publicProfileStatus === ShowExhibitorStatus.TO_MODIFY
              ? faker.lorem.paragraph()
              : undefined,

          activityFields: application.structureActivityFields,
          activityTargets: application.structureActivityTargets,
          links: [application.structureUrl].concat(
            repeate({ min: 0, max: 2 }, () => faker.internet.url()),
          ),
          logoPath: application.structureLogoPath,

          descriptionStatus,
          descriptionStatusMessage:
            descriptionStatus === ShowExhibitorStatus.TO_MODIFY
              ? faker.lorem.paragraph()
              : undefined,
          description:
            descriptionStatus === ShowExhibitorStatus.TO_BE_FILLED
              ? undefined
              : faker.lorem.paragraph().substring(0, 512),

          onStandAnimationsStatus,
          onStandAnimationsStatusMessage:
            onStandAnimationsStatus === ShowExhibitorStatus.TO_MODIFY
              ? faker.lorem.paragraph()
              : undefined,
          onStandAnimations:
            onStandAnimationsStatus === ShowExhibitorStatus.TO_BE_FILLED
              ? undefined
              : faker.lorem.lines().substring(0, 256),

          // -- Documents ------------------------------------------------------

          documentStatus,
          documentStatusMessage:
            documentStatus === ShowExhibitorStatus.TO_MODIFY
              ? faker.lorem.paragraph()
              : undefined,

          folderId: faker.string.uuid(),

          ...faker.helpers.maybe(
            () => ({
              identificationFileId: faker.string.uuid(),
              insuranceFileId: faker.string.uuid(),
              kbisFileId: faker.string.uuid(),
            }),
            { probability: 1 / 2 },
          ),

          // -- Dogs Configuration ---------------------------------------------

          dogsConfigurationStatus,
          dogsConfigurationStatusMessage:
            dogsConfigurationStatus === ShowExhibitorStatus.TO_MODIFY
              ? faker.lorem.paragraph()
              : undefined,

          // -- Stand Configuration --------------------------------------------

          standConfigurationStatus,
          standConfigurationStatusMessage:
            standConfigurationStatus === ShowExhibitorStatus.TO_MODIFY
              ? faker.lorem.paragraph()
              : undefined,

          sizeId: application.desiredStandSize.id,
          tableCount: faker.number.int({ min: 0, max: 3 }),
          hasCorner: faker.datatype.boolean({ probability: 1 / 10 }),

          // -- Perks ----------------------------------------------------------

          perksStatus,
          perksStatusMessage:
            perksStatus === ShowExhibitorStatus.TO_MODIFY
              ? faker.lorem.paragraph()
              : undefined,
        },
      })
    }),
  )

  const count = await prisma.showExhibitor.count()
  console.log(`- 👍 ${count} show exhibitors`)
}

function getExhibitorCategory({
  legalStatus,
  activityFields,
}: {
  legalStatus: ShowExhibitorApplicationLegalStatus
  activityFields: ShowActivityField[]
}) {
  if (
    legalStatus === ShowExhibitorApplicationLegalStatus.ASSOCIATION ||
    activityFields.includes(ShowActivityField.ASSOCIATION)
  ) {
    return ShowExhibitorCategory.ASSOCIATION
  }

  const serviceActivityFields: ShowActivityField[] = [
    ShowActivityField.ALTERNATIVE_MEDICINE,
    ShowActivityField.BEHAVIOR,
    ShowActivityField.CITY,
    ShowActivityField.EDUCATION,
    ShowActivityField.SENSITIZATION,
    ShowActivityField.SERVICES,
    ShowActivityField.TRAINING,
  ]

  const hasServiceActivityField = activityFields.some((activityField) =>
    serviceActivityFields.includes(activityField),
  )

  if (hasServiceActivityField) {
    return ShowExhibitorCategory.SERVICE
  }

  return ShowExhibitorCategory.SHOP
}

async function seedShowExhibitorsDogs() {
  await seeds.showExhibitors

  const exhibitors = await prisma.showExhibitor.findMany({
    where: {
      dogsConfigurationStatus: { not: ShowExhibitorStatus.TO_BE_FILLED },
    },
    select: { id: true },
  })

  await Promise.all(
    exhibitors.map((exhibitor) =>
      prisma.showExhibitorDog.createMany({
        data: repeate({ min: 1, max: 3 }, () => ({
          exhibitorId: exhibitor.id,
          gender: faker.helpers.arrayElement(Object.values(Gender)),
          idNumber: faker.string.numeric(15),
          isCategorized: faker.datatype.boolean(),
          isSterilized: faker.datatype.boolean(),
        })),
      }),
    ),
  )

  const count = await prisma.showExhibitorDog.count()
  console.log(`- 👍 ${count} show exhibitors dogs`)
}

async function seedShowInvoices() {
  await seeds.showExhibitors

  const exhibitors = await prisma.showExhibitor.findMany({
    select: { id: true },
  })

  let invoiceNumber = 1
  const now = DateTime.now()

  await Promise.all(
    exhibitors.map((exhibitor) => {
      return prisma.showInvoice.create({
        data: {
          dueDate: DateTime.fromJSDate(
            faker.date.between({
              from: now.toJSDate(),
              to: now.plus({ months: 3 }).toJSDate(),
            }),
          )
            .startOf("day")
            .toJSDate(),
          amount: faker.number.int({ min: 50, max: 300 }),
          number: `F-${new Date().getFullYear()}-${Number(invoiceNumber++).toLocaleString("fr-FR", { minimumIntegerDigits: 4, useGrouping: false })}`,
          url: faker.internet.url(),
          exhibitorId: exhibitor.id,
          status: faker.helpers.arrayElement(Object.values(ShowInvoiceStatus)),
        },
      })
    }),
  )

  const count = await prisma.showExhibitor.count()
  console.log(`- 👍 ${count} show invoices`)
}

async function seedShowSponsors() {
  await seeds.showExhibitors

  const exhibitors = await prisma.showExhibitor.findMany({
    where: {
      application: {
        sponsorshipCategory: { not: null },
      },
    },
    select: {
      isVisible: true,
      id: true,
      application: {
        select: {
          sponsorshipCategory: true,
        },
      },
    },
  })

  await prisma.showSponsor.createMany({
    data: [
      ...exhibitors.map((exhibitor) => ({
        isVisible: exhibitor.isVisible && faker.datatype.boolean(),
        exhibitorId: exhibitor.id,
        category: exhibitor.application.sponsorshipCategory!,
      })),
      ...repeate({ min: 2, max: 5 }, () => ({
        isVisible: faker.datatype.boolean(),
        category: faker.helpers.arrayElement(
          Object.values(ShowSponsorshipCategory),
        ),
        logoPath: faker.string.uuid(),
        name: faker.company.name(),
        url: faker.internet.url(),
      })),
    ],
  })

  const count = await prisma.showSponsor.count()
  console.log(`- 👍 ${count} show sponsors`)
}

async function seedShowAnimations() {
  await seeds.showExhibitors

  const exhibitors = await prisma.showExhibitor.findMany({
    select: { id: true },
  })

  let times: { start: DateTime; end: DateTime }[] = []

  ;[
    // Saturday.
    {
      start: DateTime.fromISO("2026-06-06T10:00:00.000+02:00"),
      end: DateTime.fromISO("2026-06-06T18:00:00.000+02:00"),
    },
    // Sunday.
    {
      start: DateTime.fromISO("2026-06-07T10:00:00.000+02:00"),
      end: DateTime.fromISO("2026-06-07T18:00:00.000+02:00"),
    },
  ].forEach((showDay) => {
    let startTime = showDay.start

    while (showDay.end.diff(startTime, "minutes").as("minutes") >= 10) {
      let endTime = startTime.plus({
        minutes: faker.number.int({ min: 2, max: 9 }) * 5,
      })

      if (endTime > showDay.end) {
        endTime = showDay.end
      }

      times.push({ start: startTime, end: endTime })
      startTime = endTime
    }
  })

  times = faker.helpers.shuffle(times)

  times = times.slice(4)

  await Promise.all(
    times.map(({ start, end }) =>
      prisma.showAnimation.create({
        data: {
          isVisible: faker.datatype.boolean(0.9),
          description: faker.lorem.paragraph().substring(0, 512),
          startTime: start.toJSDate(),
          endTime: end.toJSDate(),
          registrationUrl: faker.helpers.maybe(() => faker.internet.url(), {
            probability: 1 / 5,
          }),
          zone: faker.helpers.arrayElement(Object.values(ShowStandZone)),
          animators: {
            connect: faker.helpers.arrayElements(exhibitors, {
              min: 0,
              max: 2,
            }),
          },
          targets: faker.helpers.arrayElements(
            Object.values(ShowActivityTarget),
            { min: 1, max: 3 },
          ),
        },
      }),
    ),
  )

  const count = await prisma.showAnimation.count()
  console.log(`- 👍 ${count} show animations`)
}

function nullableBoolean() {
  return faker.helpers.maybe(() => faker.datatype.boolean(), {
    probability: 2 / 3,
  })
}

function repeate<T>(
  options: NonNullable<Parameters<typeof faker.number.int>[0]>,
  cb: () => T,
) {
  return Array.from({ length: faker.number.int(options) }, cb)
}
