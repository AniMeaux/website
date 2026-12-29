-- Some colors exist twice under close names. Keep a single one of each, and move
-- the animals of the other one to it.
CREATE TEMPORARY TABLE "DuplicateColor" ("name" TEXT, "keptName" TEXT);

INSERT INTO "DuplicateColor" ("name", "keptName")
VALUES
  ('Tigré et gris', 'Tigré gris'),
  ('Tigré marron', 'Tigré brun'),
  ('Tricolore diluée', 'Tricolore dilué');

-- Nothing to merge when the kept color doesn't exist, only rename the other one.
UPDATE "Color"
SET "name" = "DuplicateColor"."keptName"
FROM "DuplicateColor"
WHERE lower(trim("Color"."name")) = lower("DuplicateColor"."name")
AND NOT EXISTS (
  SELECT 1
  FROM "Color" AS "keptColor"
  WHERE lower(trim("keptColor"."name")) = lower("DuplicateColor"."keptName")
);

UPDATE "Animal"
SET "colorId" = "keptColor"."id"
FROM "DuplicateColor"
JOIN "Color" AS "color" ON lower(trim("color"."name")) = lower("DuplicateColor"."name")
JOIN "Color" AS "keptColor" ON lower(trim("keptColor"."name")) = lower("DuplicateColor"."keptName")
WHERE "Animal"."colorId" = "color"."id";

UPDATE "AnimalDraft"
SET "colorId" = "keptColor"."id"
FROM "DuplicateColor"
JOIN "Color" AS "color" ON lower(trim("color"."name")) = lower("DuplicateColor"."name")
JOIN "Color" AS "keptColor" ON lower(trim("keptColor"."name")) = lower("DuplicateColor"."keptName")
WHERE "AnimalDraft"."colorId" = "color"."id";

DELETE FROM "Color"
USING "DuplicateColor"
WHERE lower(trim("Color"."name")) = lower("DuplicateColor"."name");

DROP TABLE "DuplicateColor";
