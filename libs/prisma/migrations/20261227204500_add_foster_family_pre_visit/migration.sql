-- CreateEnum
CREATE TYPE "FosterFamilyPreVisitType" AS ENUM ('IN_PERSON', 'VIDEO');

-- AlterTable
ALTER TABLE "FosterFamily" ADD COLUMN     "preVisitDate" TIMESTAMP(3),
ADD COLUMN     "preVisitExternalName" VARCHAR(255),
ADD COLUMN     "preVisitType" "FosterFamilyPreVisitType",
ADD COLUMN     "preVisitUserId" VARCHAR(255);

-- AddForeignKey
ALTER TABLE "FosterFamily" ADD CONSTRAINT "FosterFamily_preVisitUserId_fkey" FOREIGN KEY ("preVisitUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
