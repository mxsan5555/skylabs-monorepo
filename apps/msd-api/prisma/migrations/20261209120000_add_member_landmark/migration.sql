-- Additive, non-destructive: optional vendor landmark ("google" | "manual" source). Existing rows stay NULL.
ALTER TABLE "Vendor" ADD COLUMN "landmark" TEXT,
ADD COLUMN "landmarkSource" TEXT;
ALTER TABLE "Vendor" ADD CONSTRAINT "Vendor_landmarkSource_check" CHECK ("landmarkSource" IS NULL OR "landmarkSource" IN ('google', 'manual'));
