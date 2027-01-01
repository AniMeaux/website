-- CreateEnum
CREATE TYPE "PlaceType" AS ENUM ('ASSOCIATION', 'BOARDING', 'CLINIC');

-- CreateEnum
CREATE TYPE "AnimalStayReviewReason" AS ENUM ('INCOMPLETE_HISTORY', 'POSSIBLE_RETURN');

-- CreateEnum
CREATE TYPE "AnimalStayExitReason" AS ENUM ('ADOPTION', 'DEATH', 'LOSS', 'RETURN_TO_OWNER', 'TRANSFER');

-- CreateEnum
CREATE TYPE "AnimalStayStepType" AS ENUM ('BOARDING', 'CLINIC', 'FOSTER_FAMILY', 'FREE_SITE');

-- CreateTable
CREATE TABLE "Place" (
    "id" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "address" VARCHAR(255),
    "city" VARCHAR(255),
    "email" VARCHAR(255),
    "isArchived" BOOLEAN NOT NULL DEFAULT false,
    "name" VARCHAR(255) NOT NULL,
    "phone" VARCHAR(255),
    "type" "PlaceType" NOT NULL,
    "zipCode" VARCHAR(255),

    CONSTRAINT "Place_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AnimalStay" (
    "id" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "animalId" VARCHAR(255) NOT NULL,
    "entryDate" TIMESTAMP(3) NOT NULL,
    "entryLocation" TEXT,
    "entryPlaceId" UUID,
    "entryReason" "PickUpReason" NOT NULL,
    "previousOwnerAddress" TEXT,
    "previousOwnerFirstName" VARCHAR(255),
    "previousOwnerLastName" VARCHAR(255),
    "adoptionOption" "AdoptionOption",
    "exitDate" TIMESTAMP(3),
    "isExitDateApproximate" BOOLEAN NOT NULL DEFAULT false,
    "exitLocation" TEXT,
    "exitPlaceId" UUID,
    "exitReason" "AnimalStayExitReason",
    "reviewReasons" "AnimalStayReviewReason"[] DEFAULT ARRAY[]::"AnimalStayReviewReason"[],

    CONSTRAINT "AnimalStay_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AnimalStayStep" (
    "id" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "stayId" UUID NOT NULL,
    "type" "AnimalStayStepType" NOT NULL,
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "isStartDateApproximate" BOOLEAN NOT NULL DEFAULT false,
    "isEndDateApproximate" BOOLEAN NOT NULL DEFAULT false,
    "isTemporary" BOOLEAN NOT NULL DEFAULT false,
    "comment" TEXT,
    "fosterFamilyId" VARCHAR(255),
    "placeId" UUID,
    "freeCity" VARCHAR(255),
    "freeComment" TEXT,

    CONSTRAINT "AnimalStayStep_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AnimalStayChange" (
    "id" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "stayId" UUID NOT NULL,
    "authorId" VARCHAR(255),
    "date" TIMESTAMP(3) NOT NULL,
    "managerId" VARCHAR(255),
    "status" "Status",

    CONSTRAINT "AnimalStayChange_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Place_type_name_idx" ON "Place"("type", "name");

-- CreateIndex
CREATE INDEX "AnimalStay_animalId_entryDate_idx" ON "AnimalStay"("animalId", "entryDate");

-- CreateIndex
CREATE INDEX "AnimalStay_entryPlaceId_idx" ON "AnimalStay"("entryPlaceId");

-- CreateIndex
CREATE INDEX "AnimalStay_exitPlaceId_idx" ON "AnimalStay"("exitPlaceId");

-- CreateIndex
CREATE INDEX "AnimalStayStep_stayId_startDate_idx" ON "AnimalStayStep"("stayId", "startDate");

-- CreateIndex
CREATE INDEX "AnimalStayStep_fosterFamilyId_idx" ON "AnimalStayStep"("fosterFamilyId");

-- CreateIndex
CREATE INDEX "AnimalStayStep_placeId_idx" ON "AnimalStayStep"("placeId");

-- CreateIndex
CREATE INDEX "AnimalStayChange_stayId_date_idx" ON "AnimalStayChange"("stayId", "date");

-- CreateIndex
CREATE INDEX "AnimalStayChange_authorId_idx" ON "AnimalStayChange"("authorId");

-- CreateIndex
CREATE INDEX "AnimalStayChange_managerId_idx" ON "AnimalStayChange"("managerId");

-- AddForeignKey
ALTER TABLE "AnimalStay" ADD CONSTRAINT "AnimalStay_animalId_fkey" FOREIGN KEY ("animalId") REFERENCES "Animal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnimalStay" ADD CONSTRAINT "AnimalStay_entryPlaceId_fkey" FOREIGN KEY ("entryPlaceId") REFERENCES "Place"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnimalStay" ADD CONSTRAINT "AnimalStay_exitPlaceId_fkey" FOREIGN KEY ("exitPlaceId") REFERENCES "Place"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnimalStayStep" ADD CONSTRAINT "AnimalStayStep_stayId_fkey" FOREIGN KEY ("stayId") REFERENCES "AnimalStay"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnimalStayStep" ADD CONSTRAINT "AnimalStayStep_fosterFamilyId_fkey" FOREIGN KEY ("fosterFamilyId") REFERENCES "FosterFamily"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnimalStayStep" ADD CONSTRAINT "AnimalStayStep_placeId_fkey" FOREIGN KEY ("placeId") REFERENCES "Place"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnimalStayChange" ADD CONSTRAINT "AnimalStayChange_stayId_fkey" FOREIGN KEY ("stayId") REFERENCES "AnimalStay"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnimalStayChange" ADD CONSTRAINT "AnimalStayChange_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnimalStayChange" ADD CONSTRAINT "AnimalStayChange_managerId_fkey" FOREIGN KEY ("managerId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- An animal has at most one open stay. Prisma can't describe it.
CREATE UNIQUE INDEX "AnimalStay_open_key" ON "AnimalStay"("animalId") WHERE "exitReason" IS NULL;

-- An exit has a reason, but its date can be unknown. Prisma can't describe it.
ALTER TABLE "AnimalStay" ADD CONSTRAINT "AnimalStay_exit_check"
CHECK ("exitReason" IS NOT NULL OR num_nonnulls("exitDate", "exitLocation", "exitPlaceId", "adoptionOption") = 0);

-- The place of a step matches its type. Prisma can't describe it.
ALTER TABLE "AnimalStayStep" ADD CONSTRAINT "AnimalStayStep_place_check"
CHECK (
  ("type" = 'FOSTER_FAMILY') = ("fosterFamilyId" IS NOT NULL)
  AND ("type" IN ('BOARDING', 'CLINIC')) = ("placeId" IS NOT NULL)
  AND ("type" = 'FREE_SITE' OR num_nonnulls("freeCity", "freeComment") = 0)
);

-- A change is about a single value. Prisma can't describe it.
ALTER TABLE "AnimalStayChange" ADD CONSTRAINT "AnimalStayChange_value_check"
CHECK (num_nonnulls("managerId", "status") = 1);

-- Free cats are still followed by the association, so their stay is open.
CREATE FUNCTION get_stay_exit_reason("status" "Status") RETURNS "AnimalStayExitReason" AS $$
  SELECT CASE "status"
    WHEN 'ADOPTED' THEN 'ADOPTION'
    WHEN 'DECEASED' THEN 'DEATH'
    WHEN 'LOST' THEN 'LOSS'
    WHEN 'RETURNED' THEN 'RETURN_TO_OWNER'
    WHEN 'TRANSFERRED' THEN 'TRANSFER'
  END::"AnimalStayExitReason";
$$ LANGUAGE sql IMMUTABLE;

-- Days are saved at midnight UTC, but changes are made in France.
CREATE FUNCTION get_stay_day("date" TIMESTAMP(3)) RETURNS TIMESTAMP(3) AS $$
  SELECT date_trunc('day', "date" AT TIME ZONE 'UTC' AT TIME ZONE 'Europe/Paris')::TIMESTAMP(3);
$$ LANGUAGE sql STABLE;

-- The admin doesn't write stays yet, so record what it changes in `Animal`. The
-- trigger doesn't know the author of a change, and keeps a single stay per
-- animal: a return reopens it and is marked as to be reviewed.
--
-- These triggers and functions must be removed in the migration deployed with
-- the version that writes stays.
CREATE FUNCTION record_animal_stay() RETURNS trigger AS $$
DECLARE
  "now" TIMESTAMP(3) := CURRENT_TIMESTAMP AT TIME ZONE 'UTC';
  "today" TIMESTAMP(3) := get_stay_day("now");
  "currentStayId" UUID;
  "newExitReason" "AnimalStayExitReason" := get_stay_exit_reason(NEW."status");
  "isInsert" BOOLEAN := TG_OP = 'INSERT';
  "isStatusChanged" BOOLEAN := TRUE;
  "isManagerChanged" BOOLEAN := TRUE;
  "isFosterFamilyChanged" BOOLEAN := TRUE;
  "stepEndDate" TIMESTAMP(3);
BEGIN
  IF "isInsert" THEN
    INSERT INTO "AnimalStay" ("id", "updatedAt", "animalId", "entryDate", "entryLocation", "entryReason", "exitDate", "exitReason", "adoptionOption")
    VALUES (
      gen_random_uuid(),
      "now",
      NEW."id",
      NEW."pickUpDate",
      NEW."pickUpLocation",
      NEW."pickUpReason",
      -- We only know when a new animal left if it was adopted.
      CASE WHEN NEW."status" = 'ADOPTED' THEN NEW."adoptionDate" END,
      "newExitReason",
      CASE WHEN NEW."status" = 'ADOPTED' THEN NEW."adoptionOption" END
    )
    RETURNING "id" INTO "currentStayId";
  ELSE
    "isStatusChanged" := NEW."status" <> OLD."status";
    "isManagerChanged" := NEW."managerId" IS DISTINCT FROM OLD."managerId";
    "isFosterFamilyChanged" := NEW."fosterFamilyId" IS DISTINCT FROM OLD."fosterFamilyId";

    UPDATE "AnimalStay"
    SET
      "updatedAt" = "now",
      "entryDate" = NEW."pickUpDate",
      "entryLocation" = NEW."pickUpLocation",
      "entryReason" = NEW."pickUpReason",
      "exitReason" = "newExitReason",
      "exitDate" = CASE
        WHEN NEW."status" = 'ADOPTED' AND NEW."adoptionDate" IS NOT NULL THEN NEW."adoptionDate"
        WHEN NOT "isStatusChanged" THEN "exitDate"
        WHEN "newExitReason" IS NOT NULL THEN "today"
      END,
      "isExitDateApproximate" = CASE
        WHEN NEW."status" = 'ADOPTED' AND NEW."adoptionDate" IS NOT NULL THEN FALSE
        WHEN NOT "isStatusChanged" THEN "isExitDateApproximate"
        ELSE "newExitReason" IS NOT NULL
      END,
      "adoptionOption" = CASE WHEN NEW."status" = 'ADOPTED' THEN NEW."adoptionOption" END,
      "reviewReasons" = CASE
        WHEN OLD."status" = 'ADOPTED' AND "newExitReason" IS NULL AND NOT 'POSSIBLE_RETURN' = ANY("reviewReasons")
        THEN array_append("reviewReasons", 'POSSIBLE_RETURN')
        ELSE "reviewReasons"
      END
    WHERE "animalId" = NEW."id"
    RETURNING "id" INTO "currentStayId";

    -- Close the steps that are over.
    "stepEndDate" := "today";
    IF "isStatusChanged" AND NEW."status" = 'ADOPTED' AND NEW."adoptionDate" IS NOT NULL THEN
      "stepEndDate" := NEW."adoptionDate";
    END IF;

    UPDATE "AnimalStayStep"
    SET
      "updatedAt" = "now",
      -- The adoption can be before an approximate start.
      "endDate" = CASE WHEN "startDate" > "stepEndDate" THEN "today" ELSE "stepEndDate" END,
      "isEndDateApproximate" = "stepEndDate" = "today" OR coalesce("startDate" > "stepEndDate", FALSE)
    WHERE
      "stayId" = "currentStayId"
      AND "endDate" IS NULL
      AND (
        ("type" = 'FOSTER_FAMILY' AND "isFosterFamilyChanged")
        OR ("type" = 'FREE_SITE' AND "isStatusChanged" AND OLD."status" = 'FREE')
      );

    -- A step that ends the day it started is a correction.
    DELETE FROM "AnimalStayStep" WHERE "stayId" = "currentStayId" AND "startDate" = "endDate";

    UPDATE "AnimalStayStep"
    SET "updatedAt" = "now", "freeCity" = NEW."freeCity", "freeComment" = NEW."freeComment"
    WHERE "stayId" = "currentStayId" AND "type" = 'FREE_SITE' AND "endDate" IS NULL;
  END IF;

  IF "isFosterFamilyChanged" AND NEW."fosterFamilyId" IS NOT NULL THEN
    INSERT INTO "AnimalStayStep" ("id", "updatedAt", "stayId", "type", "fosterFamilyId", "startDate", "isStartDateApproximate")
    VALUES (gen_random_uuid(), "now", "currentStayId", 'FOSTER_FAMILY', NEW."fosterFamilyId", "today", TRUE);
  END IF;

  IF "isStatusChanged" AND NEW."status" = 'FREE' THEN
    INSERT INTO "AnimalStayStep" ("id", "updatedAt", "stayId", "type", "freeCity", "freeComment", "startDate", "isStartDateApproximate")
    VALUES (gen_random_uuid(), "now", "currentStayId", 'FREE_SITE', NEW."freeCity", NEW."freeComment", "today", TRUE);
  END IF;

  IF "isStatusChanged" THEN
    INSERT INTO "AnimalStayChange" ("id", "updatedAt", "stayId", "date", "status")
    VALUES (gen_random_uuid(), "now", "currentStayId", "now", NEW."status");
  END IF;

  IF "isManagerChanged" AND NEW."managerId" IS NOT NULL THEN
    INSERT INTO "AnimalStayChange" ("id", "updatedAt", "stayId", "date", "managerId")
    VALUES (gen_random_uuid(), "now", "currentStayId", "now", NEW."managerId");
  END IF;

  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Creating triggers blocks writes until the end of the migration, so nothing can
-- change between the import and its verification.
CREATE TRIGGER "Animal_record_stay_insert"
AFTER INSERT ON "Animal"
FOR EACH ROW EXECUTE FUNCTION record_animal_stay();

CREATE TRIGGER "Animal_record_stay_update"
AFTER UPDATE ON "Animal"
FOR EACH ROW WHEN (
  (NEW."status", NEW."managerId", NEW."pickUpDate", NEW."pickUpLocation", NEW."pickUpReason", NEW."adoptionDate", NEW."adoptionOption", NEW."fosterFamilyId", NEW."freeCity", NEW."freeComment")
  IS DISTINCT FROM
  (OLD."status", OLD."managerId", OLD."pickUpDate", OLD."pickUpLocation", OLD."pickUpReason", OLD."adoptionDate", OLD."adoptionOption", OLD."fosterFamilyId", OLD."freeCity", OLD."freeComment")
)
EXECUTE FUNCTION record_animal_stay();

-- The values of the animals over time, from the activity log. It has the
-- previous and new values of each update since August 2025, and the values of
-- each created animal. Some lines can be missing, as failing to write one
-- doesn't cancel the action.
--
-- "startedAt" is unset when the value was already there before the first line,
-- or when the line that set it is missing. "endedAt" is unset for the current
-- value.
CREATE TEMPORARY TABLE "AnimalPeriod" ON COMMIT DROP AS
WITH "Field" AS (
  SELECT unnest(ARRAY['status', 'fosterFamilyId', 'managerId']) AS "field"
), "Line" AS (
  SELECT
    "Activity"."resourceId" AS "animalId",
    "Field"."field",
    "Activity"."createdAt" AS "date",
    "Activity"."userIdRef" AS "authorId",
    "Activity"."action" = 'CREATE' AS "isCreation",
    "Activity"."before"->>"Field"."field" AS "before",
    "Activity"."after"->>"Field"."field" AS "after",
    row_number() OVER "fieldLines" AS "index",
    lag("Activity"."after"->>"Field"."field") OVER "fieldLines" AS "previousAfter",
    lead("Activity"."createdAt") OVER "fieldLines" AS "nextDate"
  FROM "Activity"
  JOIN "Animal" ON "Animal"."id" = "Activity"."resourceId"
  CROSS JOIN "Field"
  WHERE
    "Activity"."resource" = 'ANIMAL'
    AND "Activity"."action" IN ('CREATE', 'UPDATE')
    AND (jsonb_exists("Activity"."before", "Field"."field") OR jsonb_exists("Activity"."after", "Field"."field"))
  WINDOW "fieldLines" AS (PARTITION BY "Activity"."resourceId", "Field"."field" ORDER BY "Activity"."createdAt", "Activity"."id")
), "Current" AS (
  SELECT "Animal"."id" AS "animalId", "Animal"."updatedAt", "Field"."field", to_jsonb("Animal")->>"Field"."field" AS "value"
  FROM "Animal"
  CROSS JOIN "Field"
), "LastLine" AS (
  SELECT * FROM "Line" WHERE "nextDate" IS NULL
)
-- The value set by each line, until the next one.
SELECT
  "Line"."animalId",
  "Line"."field",
  "Line"."after" AS "value",
  "Line"."date" AS "startedAt",
  "Line"."authorId",
  "Line"."isCreation",
  CASE
    WHEN "Line"."nextDate" IS NOT NULL THEN "Line"."nextDate"
    -- The last change is missing. It was at the latest when the animal was
    -- updated for the last time.
    WHEN "Line"."after" IS DISTINCT FROM "Current"."value" THEN greatest("Current"."updatedAt", "Line"."date")
  END AS "endedAt",
  "Line"."nextDate" IS NULL AND "Line"."after" IS DISTINCT FROM "Current"."value" AS "isIncomplete"
FROM "Line"
JOIN "Current" USING ("animalId", "field")
UNION ALL
-- The value replaced by a line, when no previous line set it.
SELECT "animalId", "field", "before", NULL, NULL, FALSE, "date", "index" > 1
FROM "Line"
WHERE NOT "isCreation" AND ("index" = 1 OR "before" IS DISTINCT FROM "previousAfter")
UNION ALL
-- The current value, when the last line didn't set it.
SELECT "Current"."animalId", "Current"."field", "Current"."value", NULL, NULL, FALSE, NULL, "LastLine"."animalId" IS NOT NULL
FROM "Current"
LEFT JOIN "LastLine" USING ("animalId", "field")
WHERE "LastLine"."animalId" IS NULL OR "LastLine"."after" IS DISTINCT FROM "Current"."value";

-- Create the first stay of every animal. `Animal` isn't changed.
INSERT INTO "AnimalStay" ("id", "updatedAt", "animalId", "entryDate", "entryLocation", "entryReason", "exitReason", "exitDate", "isExitDateApproximate", "adoptionOption", "reviewReasons")
SELECT
  gen_random_uuid(),
  CURRENT_TIMESTAMP,
  "Animal"."id",
  "Animal"."pickUpDate",
  "Animal"."pickUpLocation",
  "Animal"."pickUpReason",
  get_stay_exit_reason("Animal"."status"),
  coalesce("adoption"."date", "exit"."date"),
  "adoption"."date" IS NULL AND "exit"."date" IS NOT NULL,
  CASE WHEN "Animal"."status" = 'ADOPTED' THEN "Animal"."adoptionOption" END,
  array_remove(ARRAY[
    CASE WHEN EXISTS (
      SELECT 1 FROM "AnimalPeriod" WHERE "animalId" = "Animal"."id" AND "isIncomplete"
    ) THEN 'INCOMPLETE_HISTORY'::"AnimalStayReviewReason" END,
    -- Adopted, then back in the care of the association later.
    CASE WHEN EXISTS (
      SELECT 1
      FROM "AnimalPeriod" AS "adopted"
      JOIN "AnimalPeriod" AS "next" USING ("animalId", "field")
      WHERE
        "animalId" = "Animal"."id"
        AND "field" = 'status'
        AND "adopted"."value" = 'ADOPTED'
        AND coalesce("next"."startedAt", "next"."endedAt", 'infinity') >= "adopted"."endedAt"
        AND get_stay_exit_reason("next"."value"::"Status") IS NULL
    ) THEN 'POSSIBLE_RETURN'::"AnimalStayReviewReason" END
  ], NULL)
FROM "Animal"
LEFT JOIN LATERAL (
  SELECT "Animal"."adoptionDate" AS "date" WHERE "Animal"."status" = 'ADOPTED'
) AS "adoption" ON TRUE
LEFT JOIN LATERAL (
  SELECT get_stay_day("startedAt") AS "date"
  FROM "AnimalPeriod"
  WHERE
    "animalId" = "Animal"."id"
    AND "field" = 'status'
    AND "endedAt" IS NULL
    -- An animal created after it left didn't leave this day.
    AND NOT "isCreation"
    AND get_stay_exit_reason("Animal"."status") IS NOT NULL
) AS "exit" ON TRUE;

-- Some foster families and users can have been deleted since.
UPDATE "AnimalStay"
SET "reviewReasons" = array_prepend('INCOMPLETE_HISTORY', "reviewReasons")
WHERE
  NOT 'INCOMPLETE_HISTORY' = ANY("reviewReasons")
  AND EXISTS (
    SELECT 1
    FROM "AnimalPeriod"
    WHERE
      "AnimalPeriod"."animalId" = "AnimalStay"."animalId"
      AND "value" IS NOT NULL
      AND (
        ("field" = 'fosterFamilyId' AND NOT EXISTS (SELECT 1 FROM "FosterFamily" WHERE "id" = "value"))
        OR ("field" = 'managerId' AND NOT EXISTS (SELECT 1 FROM "User" WHERE "id" = "value"))
      )
  );

INSERT INTO "AnimalStayStep" ("id", "updatedAt", "stayId", "type", "fosterFamilyId", "freeCity", "freeComment", "startDate", "isStartDateApproximate", "endDate", "isEndDateApproximate")
SELECT
  gen_random_uuid(),
  CURRENT_TIMESTAMP,
  "AnimalStay"."id",
  CASE "field" WHEN 'status' THEN 'FREE_SITE' ELSE 'FOSTER_FAMILY' END::"AnimalStayStepType",
  "FosterFamily"."id",
  -- Only the current place of free cats is known.
  CASE WHEN "field" = 'status' AND "endedAt" IS NULL THEN "Animal"."freeCity" END,
  CASE WHEN "field" = 'status' AND "endedAt" IS NULL THEN "Animal"."freeComment" END,
  get_stay_day("startedAt"),
  "startedAt" IS NOT NULL,
  get_stay_day("endedAt"),
  "endedAt" IS NOT NULL
FROM "AnimalPeriod"
JOIN "Animal" ON "Animal"."id" = "AnimalPeriod"."animalId"
JOIN "AnimalStay" ON "AnimalStay"."animalId" = "Animal"."id"
LEFT JOIN "FosterFamily" ON "field" = 'fosterFamilyId' AND "FosterFamily"."id" = "value"
WHERE
  ("FosterFamily"."id" IS NOT NULL OR ("field" = 'status' AND "value" = 'FREE'))
  -- A step that ends the day it started is a correction.
  AND coalesce(get_stay_day("startedAt") <> get_stay_day("endedAt"), TRUE);

-- The last step of an adopted animal ends with its adoption, which is more exact
-- than the day it was saved. Old adopted animals can still have a foster family.
UPDATE "AnimalStayStep"
SET "endDate" = "AnimalStay"."exitDate", "isEndDateApproximate" = "AnimalStay"."isExitDateApproximate"
FROM "AnimalStay"
LEFT JOIN "AnimalPeriod" ON
  "AnimalPeriod"."animalId" = "AnimalStay"."animalId"
  AND "field" = 'status'
  AND "endedAt" IS NULL
WHERE
  "AnimalStay"."id" = "AnimalStayStep"."stayId"
  AND "AnimalStay"."exitDate" IS NOT NULL
  AND ("AnimalStayStep"."endDate" IS NULL OR "AnimalStayStep"."endDate" = get_stay_day("AnimalPeriod"."startedAt"))
  AND ("AnimalStayStep"."startDate" IS NULL OR "AnimalStayStep"."startDate" < "AnimalStay"."exitDate");

INSERT INTO "AnimalStayChange" ("id", "updatedAt", "stayId", "date", "authorId", "status", "managerId")
SELECT
  gen_random_uuid(),
  CURRENT_TIMESTAMP,
  "AnimalStay"."id",
  "startedAt",
  "authorId",
  CASE WHEN "field" = 'status' THEN "value"::"Status" END,
  "User"."id"
FROM "AnimalPeriod"
JOIN "AnimalStay" USING ("animalId")
LEFT JOIN "User" ON "field" = 'managerId' AND "User"."id" = "value"
WHERE "startedAt" IS NOT NULL AND ("field" = 'status' AND "value" IS NOT NULL OR "User"."id" IS NOT NULL);

-- Cancel the whole migration unless the stays match the animals.
DO $$
DECLARE
  "animalCount" INTEGER;
  "stayCount" INTEGER;
  "stayedAnimalCount" INTEGER;
  "mismatch" TEXT;
  "summary" TEXT;
BEGIN
  SELECT count(*) FROM "Animal" INTO "animalCount";
  SELECT count(*), count(DISTINCT "animalId") FROM "AnimalStay" INTO "stayCount", "stayedAnimalCount";

  IF "stayCount" <> "animalCount" OR "stayedAnimalCount" <> "animalCount" THEN
    RAISE EXCEPTION 'Stays mismatch: % animals, % stays, % animals with a stay', "animalCount", "stayCount", "stayedAnimalCount";
  END IF;

  -- The number of animals by status is the same when counted from the stays.
  WITH "animalGroups" AS (
    SELECT
      CASE WHEN "status" IN ('ADOPTED', 'DECEASED', 'FREE', 'LOST', 'RETURNED', 'TRANSFERRED') THEN "status"::TEXT ELSE 'IN_CARE' END AS "group",
      count(*) AS "count"
    FROM "Animal"
    GROUP BY 1
  ), "stayGroups" AS (
    SELECT
      CASE "exitReason"
        WHEN 'ADOPTION' THEN 'ADOPTED'
        WHEN 'DEATH' THEN 'DECEASED'
        WHEN 'LOSS' THEN 'LOST'
        WHEN 'RETURN_TO_OWNER' THEN 'RETURNED'
        WHEN 'TRANSFER' THEN 'TRANSFERRED'
        ELSE CASE
          WHEN EXISTS (SELECT 1 FROM "AnimalStayStep" WHERE "stayId" = "AnimalStay"."id" AND "type" = 'FREE_SITE' AND "endDate" IS NULL) THEN 'FREE'
          ELSE 'IN_CARE'
        END
      END AS "group",
      count(*) AS "count"
    FROM "AnimalStay"
    GROUP BY 1
  )
  SELECT string_agg(format('%s: %s animals, %s stays', "group", coalesce("animalGroups"."count", 0), coalesce("stayGroups"."count", 0)), '; ')
  FROM "animalGroups" FULL JOIN "stayGroups" USING ("group")
  WHERE "animalGroups"."count" IS DISTINCT FROM "stayGroups"."count"
  INTO "mismatch";

  IF "mismatch" IS NOT NULL THEN
    RAISE EXCEPTION 'Stays mismatch by status: %', "mismatch";
  END IF;

  -- The current step of open stays has the foster family of the animal.
  SELECT string_agg("Animal"."id", ', ')
  FROM "Animal"
  JOIN "AnimalStay" ON "AnimalStay"."animalId" = "Animal"."id" AND "AnimalStay"."exitReason" IS NULL
  WHERE ARRAY(
    SELECT "fosterFamilyId"::TEXT FROM "AnimalStayStep" WHERE "stayId" = "AnimalStay"."id" AND "type" = 'FOSTER_FAMILY' AND "endDate" IS NULL
  ) <> array_remove(ARRAY["Animal"."fosterFamilyId"::TEXT], NULL)
  INTO "mismatch";

  IF "mismatch" IS NOT NULL THEN
    RAISE EXCEPTION 'Foster family mismatch for animals: %', "mismatch";
  END IF;

  -- No step ends before it starts.
  IF EXISTS (SELECT 1 FROM "AnimalStayStep" WHERE "endDate" < "startDate") THEN
    RAISE EXCEPTION 'Some steps end before they start';
  END IF;

  SELECT format(
    '%s stays, %s approximate exits, %s possible returns, %s incomplete histories, %s steps, %s changes',
    "stayCount",
    (SELECT count(*) FROM "AnimalStay" WHERE "isExitDateApproximate"),
    (SELECT count(*) FROM "AnimalStay" WHERE 'POSSIBLE_RETURN' = ANY("reviewReasons")),
    (SELECT count(*) FROM "AnimalStay" WHERE 'INCOMPLETE_HISTORY' = ANY("reviewReasons")),
    (SELECT count(*) FROM "AnimalStayStep"),
    (SELECT count(*) FROM "AnimalStayChange")
  ) INTO "summary";

  RAISE NOTICE 'Stays import: %', "summary";
END;
$$;
