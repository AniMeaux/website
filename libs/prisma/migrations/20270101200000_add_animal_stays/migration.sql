-- CreateEnum
CREATE TYPE "OrganizationType" AS ENUM ('ASSOCIATION', 'BOARDING', 'CLINIC');

-- CreateEnum
CREATE TYPE "AnimalStayExitReason" AS ENUM ('ADOPTION', 'DEATH', 'LOSS', 'RETURN_TO_OWNER', 'TRANSFER');

-- CreateEnum
CREATE TYPE "AnimalStayStepType" AS ENUM ('BOARDING', 'CLINIC', 'FOSTER_FAMILY', 'FREE_SITE');

-- CreateTable
CREATE TABLE "Organization" (
    "id" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "address" VARCHAR(255),
    "city" VARCHAR(255),
    "email" VARCHAR(255),
    "isArchived" BOOLEAN NOT NULL DEFAULT false,
    "name" VARCHAR(255) NOT NULL,
    "phone" VARCHAR(255),
    "type" "OrganizationType" NOT NULL,
    "zipCode" VARCHAR(255),

    CONSTRAINT "Organization_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AnimalStay" (
    "id" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "animalId" VARCHAR(255) NOT NULL,
    "entryDate" TIMESTAMP(3) NOT NULL,
    "entryLocation" TEXT,
    "entryOrganizationId" UUID,
    "entryReason" "PickUpReason" NOT NULL,
    "previousOwnerAddress" TEXT,
    "previousOwnerFirstName" VARCHAR(255),
    "previousOwnerLastName" VARCHAR(255),
    "adoptionOption" "AdoptionOption",
    "exitDate" TIMESTAMP(3),
    "exitLocation" TEXT,
    "exitOrganizationId" UUID,
    "exitReason" "AnimalStayExitReason",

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
    "isTemporary" BOOLEAN NOT NULL DEFAULT false,
    "fosterFamilyId" VARCHAR(255),
    "organizationId" UUID,
    "freeCity" VARCHAR(255),
    "freeComment" TEXT,

    CONSTRAINT "AnimalStayStep_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Organization_type_name_idx" ON "Organization"("type", "name");

-- CreateIndex
CREATE INDEX "AnimalStay_animalId_entryDate_idx" ON "AnimalStay"("animalId", "entryDate");

-- CreateIndex
CREATE INDEX "AnimalStay_entryOrganizationId_idx" ON "AnimalStay"("entryOrganizationId");

-- CreateIndex
CREATE INDEX "AnimalStay_exitOrganizationId_idx" ON "AnimalStay"("exitOrganizationId");

-- CreateIndex
CREATE INDEX "AnimalStayStep_stayId_startDate_idx" ON "AnimalStayStep"("stayId", "startDate");

-- CreateIndex
CREATE INDEX "AnimalStayStep_fosterFamilyId_idx" ON "AnimalStayStep"("fosterFamilyId");

-- CreateIndex
CREATE INDEX "AnimalStayStep_organizationId_idx" ON "AnimalStayStep"("organizationId");

-- AddForeignKey
ALTER TABLE "AnimalStay" ADD CONSTRAINT "AnimalStay_animalId_fkey" FOREIGN KEY ("animalId") REFERENCES "Animal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnimalStay" ADD CONSTRAINT "AnimalStay_entryOrganizationId_fkey" FOREIGN KEY ("entryOrganizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnimalStay" ADD CONSTRAINT "AnimalStay_exitOrganizationId_fkey" FOREIGN KEY ("exitOrganizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnimalStayStep" ADD CONSTRAINT "AnimalStayStep_stayId_fkey" FOREIGN KEY ("stayId") REFERENCES "AnimalStay"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnimalStayStep" ADD CONSTRAINT "AnimalStayStep_fosterFamilyId_fkey" FOREIGN KEY ("fosterFamilyId") REFERENCES "FosterFamily"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnimalStayStep" ADD CONSTRAINT "AnimalStayStep_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "Organization"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- An animal has at most one open stay. Prisma can't describe it.
CREATE UNIQUE INDEX "AnimalStay_open_key" ON "AnimalStay"("animalId") WHERE "exitReason" IS NULL;

-- An exit has a reason, but its date can be unknown. Prisma can't describe it.
ALTER TABLE "AnimalStay" ADD CONSTRAINT "AnimalStay_exit_check"
CHECK ("exitReason" IS NOT NULL OR num_nonnulls("exitDate", "exitLocation", "exitOrganizationId", "adoptionOption") = 0);

-- The place of a step matches its type. Prisma can't describe it.
ALTER TABLE "AnimalStayStep" ADD CONSTRAINT "AnimalStayStep_place_check"
CHECK (
  ("type" = 'FOSTER_FAMILY') = ("fosterFamilyId" IS NOT NULL)
  AND ("type" IN ('BOARDING', 'CLINIC')) = ("organizationId" IS NOT NULL)
  AND ("type" = 'FREE_SITE' OR num_nonnulls("freeCity", "freeComment") = 0)
);

-- Copy the situation of an animal in its stay. Free cats are still followed by
-- the association, so their stay is open.
--
-- We don't know when the animal arrived in its foster family or on its site, nor
-- when it left unless it was adopted, so these dates are unset.
CREATE FUNCTION copy_animal_to_stay("animal" "Animal") RETURNS void AS $$
DECLARE
  "currentStayId" UUID;
  "newExitReason" "AnimalStayExitReason" := CASE "animal"."status"
    WHEN 'ADOPTED' THEN 'ADOPTION'
    WHEN 'DECEASED' THEN 'DEATH'
    WHEN 'LOST' THEN 'LOSS'
    WHEN 'RETURNED' THEN 'RETURN_TO_OWNER'
    WHEN 'TRANSFERRED' THEN 'TRANSFER'
  END;
  "isAdopted" BOOLEAN := "animal"."status" = 'ADOPTED';
  "newExitDate" TIMESTAMP(3) := CASE WHEN "isAdopted" THEN "animal"."adoptionDate" END;
  "newAdoptionOption" "AdoptionOption" := CASE WHEN "isAdopted" THEN "animal"."adoptionOption" END;
BEGIN
  UPDATE "AnimalStay"
  SET
    "updatedAt" = CURRENT_TIMESTAMP,
    "entryDate" = "animal"."pickUpDate",
    "entryLocation" = "animal"."pickUpLocation",
    "entryReason" = "animal"."pickUpReason",
    "exitDate" = "newExitDate",
    "exitReason" = "newExitReason",
    "adoptionOption" = "newAdoptionOption"
  WHERE "animalId" = "animal"."id"
  RETURNING "id" INTO "currentStayId";

  IF "currentStayId" IS NULL THEN
    INSERT INTO "AnimalStay" ("id", "updatedAt", "animalId", "entryDate", "entryLocation", "entryReason", "exitDate", "exitReason", "adoptionOption")
    VALUES (
      gen_random_uuid(),
      CURRENT_TIMESTAMP,
      "animal"."id",
      "animal"."pickUpDate",
      "animal"."pickUpLocation",
      "animal"."pickUpReason",
      "newExitDate",
      "newExitReason",
      "newAdoptionOption"
    )
    RETURNING "id" INTO "currentStayId";
  END IF;

  DELETE FROM "AnimalStayStep" WHERE "stayId" = "currentStayId";

  IF "animal"."fosterFamilyId" IS NOT NULL THEN
    INSERT INTO "AnimalStayStep" ("id", "updatedAt", "stayId", "type", "fosterFamilyId", "endDate")
    VALUES (gen_random_uuid(), CURRENT_TIMESTAMP, "currentStayId", 'FOSTER_FAMILY', "animal"."fosterFamilyId", "newExitDate");
  END IF;

  IF "animal"."status" = 'FREE' THEN
    INSERT INTO "AnimalStayStep" ("id", "updatedAt", "stayId", "type", "freeCity", "freeComment")
    VALUES (gen_random_uuid(), CURRENT_TIMESTAMP, "currentStayId", 'FREE_SITE', "animal"."freeCity", "animal"."freeComment");
  END IF;
END;
$$ LANGUAGE plpgsql;

-- The admin doesn't write stays yet, so copy what it writes in `Animal`. These
-- triggers and functions must be removed in the migration deployed with the
-- version that writes stays: they only support one stay per animal and replace
-- its steps.
CREATE FUNCTION copy_animal_to_stay_trigger() RETURNS trigger AS $$
BEGIN
  PERFORM copy_animal_to_stay(NEW);
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Creating triggers blocks writes until the end of the migration, so nothing can
-- change between the copy and its verification.
CREATE TRIGGER "Animal_copy_to_stay_insert"
AFTER INSERT ON "Animal"
FOR EACH ROW EXECUTE FUNCTION copy_animal_to_stay_trigger();

CREATE TRIGGER "Animal_copy_to_stay_update"
AFTER UPDATE ON "Animal"
FOR EACH ROW WHEN (
  (NEW."status", NEW."pickUpDate", NEW."pickUpLocation", NEW."pickUpReason", NEW."adoptionDate", NEW."adoptionOption", NEW."fosterFamilyId", NEW."freeCity", NEW."freeComment")
  IS DISTINCT FROM
  (OLD."status", OLD."pickUpDate", OLD."pickUpLocation", OLD."pickUpReason", OLD."adoptionDate", OLD."adoptionOption", OLD."fosterFamilyId", OLD."freeCity", OLD."freeComment")
)
EXECUTE FUNCTION copy_animal_to_stay_trigger();

-- Create the first stay of every existing animal. `Animal` isn't changed.
SELECT copy_animal_to_stay("Animal") FROM "Animal";

-- Cancel the whole migration unless every animal has exactly one stay, and the
-- number of animals by status is the same when counted from the stays.
DO $$
DECLARE
  "animalCount" INTEGER;
  "stayCount" INTEGER;
  "stayedAnimalCount" INTEGER;
  "mismatch" TEXT;
BEGIN
  SELECT count(*) FROM "Animal" INTO "animalCount";
  SELECT count(*), count(DISTINCT "animalId") FROM "AnimalStay" INTO "stayCount", "stayedAnimalCount";

  IF "stayCount" <> "animalCount" OR "stayedAnimalCount" <> "animalCount" THEN
    RAISE EXCEPTION 'Stays mismatch: % animals, % stays, % animals with a stay', "animalCount", "stayCount", "stayedAnimalCount";
  END IF;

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
          WHEN EXISTS (SELECT 1 FROM "AnimalStayStep" WHERE "stayId" = "AnimalStay"."id" AND "type" = 'FREE_SITE') THEN 'FREE'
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

  RAISE NOTICE 'Stays: % animals, % stays', "animalCount", "stayCount";
END;
$$;
