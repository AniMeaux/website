-- CreateEnum
CREATE TYPE "AnimalDietPrescriber" AS ENUM ('ASSOCIATION', 'OTHER', 'VETERINARIAN');

-- AlterTable
-- The free text can't be mapped to a specific prescriber.
ALTER TABLE "AnimalDiet"
ALTER COLUMN "prescribedBy" TYPE "AnimalDietPrescriber"
USING (CASE WHEN "prescribedBy" IS NULL THEN NULL ELSE 'OTHER' END)::"AnimalDietPrescriber";
