-- CreateEnum
CREATE TYPE "FosterFamilyAge" AS ENUM ('ADULT', 'JUNIOR', 'MOTHER_WITH_BABIES', 'SENIOR');

-- CreateEnum
CREATE TYPE "FosterFamilyAnswer" AS ENUM ('NO', 'UNKNOWN', 'YES');

-- CreateEnum
CREATE TYPE "FosterFamilyCare" AS ENUM ('BOTTLE_FEEDING', 'CORYZA', 'DIABETES', 'FREE_CAT_CONVALESCENCE', 'GIARDIASIS', 'HEAVY_CARE', 'QUARANTINE', 'RINGWORM');

-- CreateEnum
CREATE TYPE "FosterFamilyDuration" AS ENUM ('FEW_WEEKS', 'RETIREMENT', 'UNTIL_ADOPTION');

-- CreateEnum
CREATE TYPE "FosterFamilyTemperament" AS ENUM ('AGGRESSIVE', 'CATEGORIZED_DOG', 'DESTRUCTIVE', 'FEARFUL', 'FERAL', 'NOISY', 'NOT_HOUSE_TRAINED', 'RUNAWAY', 'SEPARATION_ANXIETY');

-- CreateEnum
CREATE TYPE "FosterFamilyType" AS ENUM ('BOARDING_KENNEL', 'INDIVIDUAL', 'OTHER', 'UNKNOWN');

-- AlterTable
ALTER TABLE "FosterFamily" ADD COLUMN     "agesToHost" "FosterFamilyAge"[] DEFAULT ARRAY[]::"FosterFamilyAge"[],
ADD COLUMN     "careToProvide" "FosterFamilyCare"[] DEFAULT ARRAY[]::"FosterFamilyCare"[],
ADD COLUMN     "durationsToHost" "FosterFamilyDuration"[] DEFAULT ARRAY[]::"FosterFamilyDuration"[],
ADD COLUMN     "gendersToHost" "Gender"[] DEFAULT ARRAY[]::"Gender"[],
ADD COLUMN     "hasBalcony" "FosterFamilyAnswer" NOT NULL DEFAULT 'UNKNOWN',
ADD COLUMN     "hasFamilyAnimals" "FosterFamilyAnswer" NOT NULL DEFAULT 'UNKNOWN',
ADD COLUMN     "hasSecuredWindows" "FosterFamilyAnswer" NOT NULL DEFAULT 'UNKNOWN',
ADD COLUMN     "hasSupplyAccess" "FosterFamilyAnswer" NOT NULL DEFAULT 'UNKNOWN',
ADD COLUMN     "hasVehicle" "FosterFamilyAnswer" NOT NULL DEFAULT 'UNKNOWN',
ADD COLUMN     "hasVetAccess" "FosterFamilyAnswer" NOT NULL DEFAULT 'UNKNOWN',
ADD COLUMN     "hasChildren" "FosterFamilyAnswer" NOT NULL DEFAULT 'UNKNOWN',
ADD COLUMN     "surface" INTEGER,
ADD COLUMN     "temperamentsToHost" "FosterFamilyTemperament"[] DEFAULT ARRAY[]::"FosterFamilyTemperament"[],
ADD COLUMN     "type" "FosterFamilyType" NOT NULL DEFAULT 'UNKNOWN',
ADD COLUMN     "childrenBirthYears" INTEGER[] DEFAULT ARRAY[]::INTEGER[];

-- CreateTable
CREATE TABLE "FosterFamilyAnimal" (
    "id" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "fosterFamilyId" VARCHAR(255) NOT NULL,
    "birthYear" INTEGER,
    "gender" "Gender" NOT NULL,
    "isSterilized" "FosterFamilyAnswer" NOT NULL DEFAULT 'UNKNOWN',
    "isVaccinated" "FosterFamilyAnswer" NOT NULL DEFAULT 'UNKNOWN',
    "screeningFelv" "ScreeningResult" NOT NULL DEFAULT 'UNKNOWN',
    "screeningFiv" "ScreeningResult" NOT NULL DEFAULT 'UNKNOWN',
    "species" "Species" NOT NULL,

    CONSTRAINT "FosterFamilyAnimal_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FosterFamilyAnimal_fosterFamilyId_idx" ON "FosterFamilyAnimal"("fosterFamilyId");

-- AddForeignKey
ALTER TABLE "FosterFamilyAnimal" ADD CONSTRAINT "FosterFamilyAnimal_fosterFamilyId_fkey" FOREIGN KEY ("fosterFamilyId") REFERENCES "FosterFamily"("id") ON DELETE CASCADE ON UPDATE CASCADE;
