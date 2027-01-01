-- CreateEnum
CREATE TYPE "PlaceType" AS ENUM ('ASSOCIATION', 'BOARDING', 'CLINIC');

-- CreateEnum
CREATE TYPE "AnimalStayExitReason" AS ENUM ('ADOPTION', 'DEATH', 'LOSS', 'RETURN_TO_OWNER', 'TRANSFER');

-- CreateEnum
CREATE TYPE "AnimalStayStepType" AS ENUM ('BOARDING', 'CLINIC', 'FOSTER_FAMILY', 'FREE_SITE');

-- CreateTable
CREATE TABLE "Place" (
    "id" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "address" VARCHAR(255),
    "city" VARCHAR(255),
    "email" VARCHAR(255),
    "isArchived" BOOLEAN NOT NULL DEFAULT false,
    "name" VARCHAR(255) NOT NULL,
    "phone" VARCHAR(255),
    "type" "PlaceType" NOT NULL,
    "zipCode" VARCHAR(255),

    CONSTRAINT "Place_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AnimalStay" (
    "id" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "animalId" VARCHAR(255) NOT NULL,
    "entryDate" TIMESTAMP(3) NOT NULL,
    "entryLocation" TEXT,
    "entryPlaceId" UUID,
    "entryReason" "PickUpReason" NOT NULL,
    "previousOwnerAddress" TEXT,
    "previousOwnerFirstName" VARCHAR(255),
    "previousOwnerLastName" VARCHAR(255),
    "adoptionOption" "AdoptionOption",
    "exitDate" TIMESTAMP(3),
    "exitLocation" TEXT,
    "exitPlaceId" UUID,
    "exitReason" "AnimalStayExitReason",

    CONSTRAINT "AnimalStay_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AnimalStayStep" (
    "id" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "stayId" UUID NOT NULL,
    "type" "AnimalStayStepType" NOT NULL,
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "isTemporary" BOOLEAN NOT NULL DEFAULT false,
    "comment" TEXT,
    "fosterFamilyId" VARCHAR(255),
    "placeId" UUID,
    "freeCity" VARCHAR(255),
    "freeComment" TEXT,

    CONSTRAINT "AnimalStayStep_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Place_type_name_idx" ON "Place"("type", "name");

-- CreateIndex
CREATE INDEX "AnimalStay_animalId_entryDate_idx" ON "AnimalStay"("animalId", "entryDate");

-- CreateIndex
CREATE INDEX "AnimalStay_entryPlaceId_idx" ON "AnimalStay"("entryPlaceId");

-- CreateIndex
CREATE INDEX "AnimalStay_exitPlaceId_idx" ON "AnimalStay"("exitPlaceId");

-- CreateIndex
CREATE INDEX "AnimalStayStep_stayId_startDate_idx" ON "AnimalStayStep"("stayId", "startDate");

-- CreateIndex
CREATE INDEX "AnimalStayStep_fosterFamilyId_idx" ON "AnimalStayStep"("fosterFamilyId");

-- CreateIndex
CREATE INDEX "AnimalStayStep_placeId_idx" ON "AnimalStayStep"("placeId");

-- AddForeignKey
ALTER TABLE "AnimalStay" ADD CONSTRAINT "AnimalStay_animalId_fkey" FOREIGN KEY ("animalId") REFERENCES "Animal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnimalStay" ADD CONSTRAINT "AnimalStay_entryPlaceId_fkey" FOREIGN KEY ("entryPlaceId") REFERENCES "Place"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnimalStay" ADD CONSTRAINT "AnimalStay_exitPlaceId_fkey" FOREIGN KEY ("exitPlaceId") REFERENCES "Place"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnimalStayStep" ADD CONSTRAINT "AnimalStayStep_stayId_fkey" FOREIGN KEY ("stayId") REFERENCES "AnimalStay"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnimalStayStep" ADD CONSTRAINT "AnimalStayStep_fosterFamilyId_fkey" FOREIGN KEY ("fosterFamilyId") REFERENCES "FosterFamily"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnimalStayStep" ADD CONSTRAINT "AnimalStayStep_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "Place"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- An animal has at most one open stay. Prisma can't describe it.
CREATE UNIQUE INDEX "AnimalStay_open_key" ON "AnimalStay"("animalId") WHERE "exitReason" IS NULL;

-- An exit has a reason, but its date can be unknown. Prisma can't describe it.
ALTER TABLE "AnimalStay" ADD CONSTRAINT "AnimalStay_exit_check"
CHECK ("exitReason" IS NOT NULL OR num_nonnulls("exitDate", "exitLocation", "exitPlaceId", "adoptionOption") = 0);

-- The place of a step matches its type. Prisma can't describe it.
ALTER TABLE "AnimalStayStep" ADD CONSTRAINT "AnimalStayStep_place_check"
CHECK (
  ("type" = 'FOSTER_FAMILY') = ("fosterFamilyId" IS NOT NULL)
  AND ("type" IN ('BOARDING', 'CLINIC')) = ("placeId" IS NOT NULL)
  AND ("type" = 'FREE_SITE' OR num_nonnulls("freeCity", "freeComment") = 0)
);
