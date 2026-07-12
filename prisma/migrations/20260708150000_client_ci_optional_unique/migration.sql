-- Make ci optional
ALTER TABLE "clients" ALTER COLUMN "ci" DROP NOT NULL;

-- Resolve pre-existing duplicate (empresa_id, ci) values: keep ci only on the oldest
-- record of each duplicate group, clear it on the rest, so the unique index below can be created.
UPDATE "clients" c
SET "ci" = NULL
WHERE c."ci" IS NOT NULL
  AND c."id" <> (
    SELECT MIN(c2."id")
    FROM "clients" c2
    WHERE c2."empresa_id" = c."empresa_id" AND c2."ci" = c."ci"
  );

-- CreateIndex
CREATE UNIQUE INDEX "clients_empresa_id_ci_key" ON "clients"("empresa_id", "ci");
