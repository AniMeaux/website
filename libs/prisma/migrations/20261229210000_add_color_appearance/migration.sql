-- CreateEnum
CREATE TYPE "ColorPattern" AS ENUM ('BICOLOR', 'BRINDLE', 'COLORPOINT', 'MERLE', 'SOLID', 'TABBY', 'TABBY_WITH_WHITE', 'TORTOISESHELL', 'TRICOLOR', 'WITH_WHITE');

-- CreateEnum
CREATE TYPE "ColorShade" AS ENUM ('BEIGE', 'BLACK', 'BLUE', 'BROWN', 'CHOCOLATE', 'CREAM', 'FAWN', 'GREY', 'RED', 'WHITE');

-- AlterTable
ALTER TABLE "Color" ADD COLUMN     "mainShade" "ColorShade",
ADD COLUMN     "markShade" "ColorShade",
ADD COLUMN     "pattern" "ColorPattern";

-- Name all the tabby colors the same way.
UPDATE "Color"
SET "name" = 'Tigré brun'
WHERE lower(trim("name")) = 'tigré'
AND NOT EXISTS (SELECT 1 FROM "Color" WHERE lower(trim("name")) = 'tigré brun');

UPDATE "Color"
SET "name" = 'Tigré brun et blanc'
WHERE lower(trim("name")) = 'tigré et blanc'
AND NOT EXISTS (SELECT 1 FROM "Color" WHERE lower(trim("name")) = 'tigré brun et blanc');

UPDATE "Color"
SET "name" = 'Tigré gris'
WHERE lower(trim("name")) = 'tigré et gris'
AND NOT EXISTS (SELECT 1 FROM "Color" WHERE lower(trim("name")) = 'tigré gris');

UPDATE "Color"
SET "name" = 'Tigré roux'
WHERE lower(trim("name")) = 'tigré et roux'
AND NOT EXISTS (SELECT 1 FROM "Color" WHERE lower(trim("name")) = 'tigré roux');

-- Add the missing colors.
INSERT INTO "Color" ("id", "updatedAt", "name")
SELECT gen_random_uuid()::text, now(), "newColor"."name"
FROM (
  VALUES
    ('Crème et blanc'),
    ('Ecaille de tortue diluée'),
    ('Tigré gris et blanc'),
    ('Tigré roux et blanc'),
    ('Tricolore dilué')
) AS "newColor" ("name")
WHERE NOT EXISTS (
  SELECT 1 FROM "Color" WHERE lower(trim("Color"."name")) = lower("newColor"."name")
);

-- Describe the existing colors. The others can be described in the admin.
UPDATE "Color"
SET
  "pattern" = "appearance"."pattern"::"ColorPattern",
  "mainShade" = "appearance"."mainShade"::"ColorShade",
  "markShade" = "appearance"."markShade"::"ColorShade"
FROM (
  VALUES
    ('beige', 'SOLID', 'BEIGE', NULL),
    ('blanc', 'SOLID', 'WHITE', NULL),
    ('bleu', 'SOLID', 'BLUE', NULL),
    ('bleu merle', 'MERLE', 'BLUE', 'BLACK'),
    ('bringé', 'BRINDLE', 'FAWN', 'BLACK'),
    ('chocolat', 'SOLID', 'CHOCOLATE', NULL),
    ('crème', 'SOLID', 'CREAM', NULL),
    ('ecaille de tortue', 'TORTOISESHELL', 'BLACK', 'RED'),
    ('écaille de tortue', 'TORTOISESHELL', 'BLACK', 'RED'),
    ('écaille de tortue diluée', 'TORTOISESHELL', 'BLUE', 'CREAM'),
    ('Écaille de tortue diluée', 'TORTOISESHELL', 'BLUE', 'CREAM'),
    -- `lower` ignores accented letters with some locales.
    ('Écaille de tortue', 'TORTOISESHELL', 'BLACK', 'RED'),
    ('fauve', 'SOLID', 'FAWN', NULL),
    ('fauve et noir', 'BICOLOR', 'FAWN', 'BLACK'),
    ('gris', 'SOLID', 'GREY', NULL),
    ('gris et blanc', 'WITH_WHITE', 'GREY', 'WHITE'),
    ('marron', 'SOLID', 'BROWN', NULL),
    ('marron et blanc', 'WITH_WHITE', 'BROWN', 'WHITE'),
    ('noir', 'SOLID', 'BLACK', NULL),
    ('noir et blanc', 'WITH_WHITE', 'BLACK', 'WHITE'),
    ('roux', 'SOLID', 'RED', NULL),
    ('roux et blanc', 'WITH_WHITE', 'RED', 'WHITE'),
    ('tigré brun', 'TABBY', 'BROWN', 'BLACK'),
    ('tigré brun et blanc', 'TABBY_WITH_WHITE', 'BROWN', 'BLACK'),
    ('tigré gris', 'TABBY', 'GREY', 'BLACK'),
    ('tigré roux', 'TABBY', 'RED', 'BROWN'),
    ('tricolore', 'TRICOLOR', 'RED', 'BLACK'),
    ('typé siamois', 'COLORPOINT', 'CREAM', 'CHOCOLATE'),
    ('crème et blanc', 'WITH_WHITE', 'CREAM', 'WHITE'),
    ('ecaille de tortue diluée', 'TORTOISESHELL', 'BLUE', 'CREAM'),
    ('tigré gris et blanc', 'TABBY_WITH_WHITE', 'GREY', 'BLACK'),
    ('tigré roux et blanc', 'TABBY_WITH_WHITE', 'RED', 'BROWN'),
    ('tricolore dilué', 'TRICOLOR', 'CREAM', 'BLUE')
) AS "appearance" ("name", "pattern", "mainShade", "markShade")
WHERE lower(trim("Color"."name")) = "appearance"."name";
