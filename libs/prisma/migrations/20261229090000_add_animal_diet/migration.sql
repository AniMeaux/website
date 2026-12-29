-- CreateTable
CREATE TABLE "AnimalDiet" (
    "id" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "animalId" VARCHAR(255),
    "draftOwnerId" TEXT,
    "isSpecific" BOOLEAN NOT NULL,
    "endDate" TIMESTAMP(3),
    "food" TEXT,
    "prescribedBy" VARCHAR(255),
    "quantity" VARCHAR(255),
    "reason" TEXT,
    "startDate" TIMESTAMP(3),

    CONSTRAINT "AnimalDiet_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AnimalDiet_animalId_key" ON "AnimalDiet"("animalId");

-- CreateIndex
CREATE UNIQUE INDEX "AnimalDiet_draftOwnerId_key" ON "AnimalDiet"("draftOwnerId");

-- AddForeignKey
ALTER TABLE "AnimalDiet" ADD CONSTRAINT "AnimalDiet_animalId_fkey" FOREIGN KEY ("animalId") REFERENCES "Animal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnimalDiet" ADD CONSTRAINT "AnimalDiet_draftOwnerId_fkey" FOREIGN KEY ("draftOwnerId") REFERENCES "AnimalDraft"("ownerId") ON DELETE CASCADE ON UPDATE CASCADE;
