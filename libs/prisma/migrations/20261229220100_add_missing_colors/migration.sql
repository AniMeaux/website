-- New enum values can't be used in the migration that adds them, that's why this
-- is a separate one.

-- Add the missing colors.
INSERT INTO "Color" ("id", "updatedAt", "name")
SELECT gen_random_uuid()::text, now(), "newColor"."name"
FROM (
  VALUES
    ('Beige et blanc'),
    ('Fauve charbonné'),
    ('Noir et feu'),
    ('Sable'),
    ('Tan'),
    ('Tigré tricolore')
) AS "newColor" ("name")
WHERE NOT EXISTS (
  SELECT 1 FROM "Color" WHERE lower(trim("Color"."name")) = lower("newColor"."name")
);

-- Describe the new colors, and the existing ones that the previous migration
-- missed. Keep what has been chosen in the admin since then.
UPDATE "Color"
SET
  "pattern" = "appearance"."pattern"::"ColorPattern",
  "mainShade" = "appearance"."mainShade"::"ColorShade",
  "markShade" = "appearance"."markShade"::"ColorShade"
FROM (
  VALUES
    ('beige et blanc', 'WITH_WHITE', 'BEIGE', 'WHITE'),
    ('fauve charbonné', 'CHARCOAL', 'FAWN', 'BLACK'),
    ('noir et feu', 'BICOLOR', 'BLACK', 'TAN'),
    ('sable', 'SOLID', 'SAND', NULL),
    ('tan', 'SOLID', 'TAN', NULL),
    ('tigré tricolore', 'TABBY_TRICOLOR', 'RED', 'BLACK'),
    ('tigré et gris', 'TABBY', 'GREY', 'BLACK'),
    ('tigré et roux', 'TABBY', 'RED', 'BROWN'),
    ('tigré marron', 'TABBY', 'BROWN', 'BLACK'),
    ('tricolore diluée', 'TRICOLOR', 'CREAM', 'BLUE')
) AS "appearance" ("name", "pattern", "mainShade", "markShade")
WHERE lower(trim("Color"."name")) = "appearance"."name"
AND "Color"."pattern" IS NULL;
