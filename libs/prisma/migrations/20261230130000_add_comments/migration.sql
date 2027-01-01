-- CreateTable
CREATE TABLE "Comment" (
    "id" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "animalId" VARCHAR(255),
    "fosterFamilyId" VARCHAR(255),
    "authorId" VARCHAR(255),
    "effectiveDate" TIMESTAMP(3),
    "text" TEXT NOT NULL,
    "textUpdatedAt" TIMESTAMP(3),

    CONSTRAINT "Comment_pkey" PRIMARY KEY ("id"),
    -- A comment is about a single resource. Prisma can't describe it.
    CONSTRAINT "Comment_resource_check" CHECK (num_nonnulls("animalId", "fosterFamilyId") = 1)
);

-- CreateIndex
CREATE INDEX "Comment_animalId_effectiveDate_idx" ON "Comment"("animalId", "effectiveDate");

-- CreateIndex
CREATE INDEX "Comment_fosterFamilyId_effectiveDate_idx" ON "Comment"("fosterFamilyId", "effectiveDate");

-- CreateIndex
CREATE INDEX "Comment_authorId_idx" ON "Comment"("authorId");

-- AddForeignKey
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_animalId_fkey" FOREIGN KEY ("animalId") REFERENCES "Animal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_fosterFamilyId_fkey" FOREIGN KEY ("fosterFamilyId") REFERENCES "FosterFamily"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Comment" ADD CONSTRAINT "Comment_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- The previous version of the app still runs while this migration is applied,
-- and can be restored after a failed deployment. It writes the previous columns,
-- so import what it writes too. The new version never writes them.
CREATE FUNCTION import_legacy_comments() RETURNS trigger AS $$
BEGIN
  IF NEW."comments" ~ '\S' THEN
    INSERT INTO "Comment" ("id", "updatedAt", "animalId", "fosterFamilyId", "text")
    VALUES (
      gen_random_uuid(),
      CURRENT_TIMESTAMP,
      CASE WHEN TG_TABLE_NAME = 'Animal' THEN NEW."id" END,
      CASE WHEN TG_TABLE_NAME = 'FosterFamily' THEN NEW."id" END,
      NEW."comments"
    );
  END IF;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Creating triggers blocks writes until the end of the migration, so nothing can
-- change between the import and its verification.
CREATE TRIGGER "Animal_import_legacy_comments_insert"
AFTER INSERT ON "Animal"
FOR EACH ROW EXECUTE FUNCTION import_legacy_comments();

CREATE TRIGGER "Animal_import_legacy_comments_update"
AFTER UPDATE ON "Animal"
FOR EACH ROW WHEN (NEW."comments" IS DISTINCT FROM OLD."comments")
EXECUTE FUNCTION import_legacy_comments();

CREATE TRIGGER "FosterFamily_import_legacy_comments_insert"
AFTER INSERT ON "FosterFamily"
FOR EACH ROW EXECUTE FUNCTION import_legacy_comments();

CREATE TRIGGER "FosterFamily_import_legacy_comments_update"
AFTER UPDATE ON "FosterFamily"
FOR EACH ROW WHEN (NEW."comments" IS DISTINCT FROM OLD."comments")
EXECUTE FUNCTION import_legacy_comments();

-- Import the previous texts as is. We don't know who wrote them nor when, so
-- they have no author nor date. The previous columns are kept.
INSERT INTO "Comment" ("id", "updatedAt", "animalId", "text")
SELECT gen_random_uuid(), CURRENT_TIMESTAMP, "id", "comments"
FROM "Animal"
WHERE "comments" ~ '\S';

INSERT INTO "Comment" ("id", "updatedAt", "fosterFamilyId", "text")
SELECT gen_random_uuid(), CURRENT_TIMESTAMP, "id", "comments"
FROM "FosterFamily"
WHERE "comments" ~ '\S';

-- Cancel the whole migration unless every text has been imported identically.
DO $$
DECLARE
  "expectedCount" INTEGER;
  "importedCount" INTEGER;
  "identicalCount" INTEGER;
BEGIN
  SELECT
    (SELECT count(*) FROM "Animal" WHERE "comments" ~ '\S')
    + (SELECT count(*) FROM "FosterFamily" WHERE "comments" ~ '\S')
  INTO "expectedCount";

  SELECT count(*) FROM "Comment" INTO "importedCount";

  SELECT
    (SELECT count(*) FROM "Animal" JOIN "Comment" ON "Comment"."animalId" = "Animal"."id" AND "Comment"."text" = "Animal"."comments")
    + (SELECT count(*) FROM "FosterFamily" JOIN "Comment" ON "Comment"."fosterFamilyId" = "FosterFamily"."id" AND "Comment"."text" = "FosterFamily"."comments")
  INTO "identicalCount";

  IF "importedCount" <> "expectedCount" OR "identicalCount" <> "expectedCount" THEN
    RAISE EXCEPTION 'Comments import mismatch: % expected, % imported, % identical', "expectedCount", "importedCount", "identicalCount";
  END IF;

  RAISE NOTICE 'Comments import: % expected, % imported, % identical', "expectedCount", "importedCount", "identicalCount";
END;
$$;
