-- AlterTable
ALTER TABLE "Animal" ADD COLUMN     "hasPendingRequest" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "LikedAnimalName" (
    "name" VARCHAR(255) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "gender" "Gender" NOT NULL,

    CONSTRAINT "LikedAnimalName_pkey" PRIMARY KEY ("name")
);
