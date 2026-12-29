-- AlterTable
ALTER TABLE "Animal" ADD COLUMN     "diagnosisDate" TIMESTAMP(3),
ADD COLUMN     "diagnosisVeterinarian" VARCHAR(255),
ADD COLUMN     "lastDewormingDate" TIMESTAMP(3),
ADD COLUMN     "lastDewormingProduct" VARCHAR(255),
ADD COLUMN     "lastFleaTreatmentDate" TIMESTAMP(3),
ADD COLUMN     "lastFleaTreatmentProduct" VARCHAR(255),
ADD COLUMN     "lastVaccinationDate" TIMESTAMP(3),
ADD COLUMN     "screeningFelvDate" TIMESTAMP(3),
ADD COLUMN     "screeningFivDate" TIMESTAMP(3),
ADD COLUMN     "sterilizationDate" TIMESTAMP(3);
