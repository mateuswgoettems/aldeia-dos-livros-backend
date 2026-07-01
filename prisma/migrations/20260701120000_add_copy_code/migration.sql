-- Add code column, backfill existing rows, then enforce NOT NULL + unique
ALTER TABLE "Copy" ADD COLUMN "code" VARCHAR(10);
UPDATE "Copy" SET "code" = LPAD(CAST("id" AS TEXT), 5, '0');
ALTER TABLE "Copy" ALTER COLUMN "code" SET NOT NULL;
CREATE UNIQUE INDEX "Copy_code_key" ON "Copy"("code");
CREATE INDEX "Copy_code_idx" ON "Copy"("code");
