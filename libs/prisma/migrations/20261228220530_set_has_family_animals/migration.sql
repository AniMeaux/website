-- Foster families with species already present do have animals, even if we don't
-- know each of them yet.
UPDATE "FosterFamily"
SET "hasFamilyAnimals" = 'YES'
WHERE "hasFamilyAnimals" = 'UNKNOWN'
AND cardinality("speciesAlreadyPresent") > 0;
