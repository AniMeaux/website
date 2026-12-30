-- AlterTable
ALTER TABLE "AnimalDraft" ADD COLUMN     "isSterilizationDateUnknown" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "sterilizationDate" TIMESTAMP(3);
