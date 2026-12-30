-- Names liked before this migration are kept without a user because we don't
-- know who liked them.

-- AlterTable
ALTER TABLE "LikedAnimalName" ADD COLUMN     "id" VARCHAR(255),
ADD COLUMN     "userId" VARCHAR(255);

UPDATE "LikedAnimalName" SET "id" = gen_random_uuid()::text;

ALTER TABLE "LikedAnimalName" ALTER COLUMN "id" SET NOT NULL,
DROP CONSTRAINT "LikedAnimalName_pkey",
ADD CONSTRAINT "LikedAnimalName_pkey" PRIMARY KEY ("id");

-- CreateIndex
CREATE UNIQUE INDEX "LikedAnimalName_userId_name_key" ON "LikedAnimalName"("userId", "name");

-- AddForeignKey
ALTER TABLE "LikedAnimalName" ADD CONSTRAINT "LikedAnimalName_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
