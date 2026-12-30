-- CreateTable
CREATE TABLE "FosterFamilyAbsence" (
    "id" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "fosterFamilyId" VARCHAR(255) NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FosterFamilyAbsence_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "FosterFamilyAbsence_fosterFamilyId_endDate_idx" ON "FosterFamilyAbsence"("fosterFamilyId", "endDate");

-- AddForeignKey
ALTER TABLE "FosterFamilyAbsence" ADD CONSTRAINT "FosterFamilyAbsence_fosterFamilyId_fkey" FOREIGN KEY ("fosterFamilyId") REFERENCES "FosterFamily"("id") ON DELETE CASCADE ON UPDATE CASCADE;
