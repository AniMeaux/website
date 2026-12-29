-- CreateEnum
CREATE TYPE "AnimalWeigher" AS ENUM ('ASSOCIATION', 'FOSTER_FAMILY', 'VETERINARIAN');

-- CreateTable
CREATE TABLE "AnimalWeighing" (
    "id" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "animalId" VARCHAR(255) NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "weighedBy" "AnimalWeigher",
    "weightInGrams" INTEGER NOT NULL,

    CONSTRAINT "AnimalWeighing_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AnimalWeighing_animalId_date_idx" ON "AnimalWeighing"("animalId", "date");

-- AddForeignKey
ALTER TABLE "AnimalWeighing" ADD CONSTRAINT "AnimalWeighing_animalId_fkey" FOREIGN KEY ("animalId") REFERENCES "Animal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

