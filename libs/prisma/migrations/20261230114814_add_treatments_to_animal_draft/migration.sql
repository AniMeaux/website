-- AlterTable
ALTER TABLE "AnimalDraft" ADD COLUMN     "lastDewormingDate" TIMESTAMP(3),
ADD COLUMN     "lastDewormingProduct" VARCHAR(255),
ADD COLUMN     "lastFleaTreatmentDate" TIMESTAMP(3),
ADD COLUMN     "lastFleaTreatmentProduct" VARCHAR(255),
ADD COLUMN     "lastVaccinationDate" TIMESTAMP(3);
