-- Add updatedAt with a constant default (SQLite requirement).
ALTER TABLE "Paste"
ADD COLUMN "updatedAt" DATETIME NOT NULL DEFAULT '1970-01-01 00:00:00';

-- Preserve the original creation date for existing pastes.
UPDATE "Paste"
SET "updatedAt" = "createdAt";

ALTER TABLE "Paste"
ADD COLUMN "views" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "Paste"
ADD COLUMN "ownerId" TEXT;

CREATE INDEX "Paste_ownerId_createdAt_idx"
ON "Paste"("ownerId", "createdAt");
