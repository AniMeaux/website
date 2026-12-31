-- AlterEnum
ALTER TYPE "FosterFamilyAvailability" ADD VALUE 'EXCLUSIVE';

-- AlterTable
ALTER TABLE "FosterFamily" ADD COLUMN     "exclusivityReason" TEXT;
