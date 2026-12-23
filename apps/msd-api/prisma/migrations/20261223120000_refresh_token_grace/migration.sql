-- Refresh-token rotation grace retry (approved 2026-12-23). Additive only: every new column is
-- nullable, so existing sessions keep working and legacy revoked rows (revokedReason NULL) can
-- never be granted a grace retry.

CREATE TYPE "RefreshRevokeReason" AS ENUM (
  'ROTATED',
  'LOGOUT',
  'ADMIN_REVOKE',
  'REPLAY_DETECTED',
  'REPLAY_GRACE',
  'ACCOUNT_BLOCKED'
);

ALTER TABLE "RefreshSession"
  ADD COLUMN "revokedReason" "RefreshRevokeReason",
  ADD COLUMN "rotatedFromId" TEXT,
  ADD COLUMN "rotatedAt" TIMESTAMP(3),
  ADD COLUMN "graceUsedAt" TIMESTAMP(3);

ALTER TABLE "RefreshSession"
  ADD CONSTRAINT "RefreshSession_rotatedFromId_fkey"
  FOREIGN KEY ("rotatedFromId") REFERENCES "RefreshSession"("id") ON DELETE SET NULL ON UPDATE CASCADE;

CREATE INDEX "RefreshSession_rotatedFromId_idx" ON "RefreshSession"("rotatedFromId");

-- The hard guarantee against a forked session chain: a session may have at most one LIVE child.
-- Not representable in schema.prisma, so `prisma migrate dev` will want to drop it: keep it.
CREATE UNIQUE INDEX "RefreshSession_one_live_child"
  ON "RefreshSession"("rotatedFromId")
  WHERE "revokedAt" IS NULL AND "rotatedFromId" IS NOT NULL;
