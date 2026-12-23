import * as crypto from 'crypto';
import bcrypt from 'bcrypt';
import { prisma } from '../lib/prisma';
import { env } from '../config/env';
import { ApiError } from '../lib/http';
import type { Prisma, RefreshRevokeReason } from '../generated/prisma-client';

const REFRESH_TOKEN_BYTES = 48;
const REFRESH_HASH_ROUNDS = 10;

function generateOpaqueToken(): string {
  return crypto.randomBytes(REFRESH_TOKEN_BYTES).toString('base64url');
}

function computeLookupHash(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

interface SessionMeta {
  deviceInfo?: string;
  ip?: string;
  userAgent?: string;
}

type Client = Pick<Prisma.TransactionClient, 'refreshSession'>;

/** Builds a session row (and its opaque token) without writing it, so the slow bcrypt hash runs
 *  before any transaction opens. */
async function buildSession(userId: string, meta: SessionMeta, rotatedFromId?: string) {
  const token = generateOpaqueToken();
  const hashedToken = await bcrypt.hash(token, REFRESH_HASH_ROUNDS);
  const lookupHash = computeLookupHash(token);
  const expiresAt = new Date(Date.now() + env.jwtRefreshTtlDays * 24 * 60 * 60 * 1000);
  const data: Prisma.RefreshSessionUncheckedCreateInput = { userId, hashedToken, lookupHash, expiresAt, ...meta, ...(rotatedFromId ? { rotatedFromId } : {}) };
  return { token, data };
}

/** Issues a brand-new refresh session (login, OAuth, or the first token of a chain). */
export async function issueRefreshSession(userId: string, meta: SessionMeta = {}): Promise<string> {
  const { token, data } = await buildSession(userId, meta);
  await prisma.refreshSession.create({ data });
  return token;
}

/**
 * Finds the session matching `presentedToken`, under an optional extra `where` (e.g. only
 * non-expired). Tries the O(1) `lookupHash` index first — every session issued by
 * `issueRefreshSession` above has one. Falls back to the historical O(n) bcrypt-compare scan
 * only across sessions that DON'T have a `lookupHash` yet (issued before this column existed —
 * see schema.prisma's own doc comment); those get a `lookupHash` for free the next time they
 * rotate via `issueRefreshSession`, so the fallback set shrinks to zero over time on its own.
 */
async function findSessionByToken(
  presentedToken: string,
  where: Prisma.RefreshSessionWhereInput,
): Promise<Prisma.RefreshSessionGetPayload<object> | null> {
  const lookupHash = computeLookupHash(presentedToken);
  const fast = await prisma.refreshSession.findFirst({ where: { ...where, lookupHash } });
  if (fast) return fast;

  const legacyCandidates = await prisma.refreshSession.findMany({ where: { ...where, lookupHash: null } });
  for (const candidate of legacyCandidates) {
    if (await bcrypt.compare(presentedToken, candidate.hashedToken)) return candidate;
  }
  return null;
}

export interface RotatedSession {
  userId: string;
  roles: string[];
  token: string;
}

/** Thrown inside a transaction to roll it back and send the caller down the replay path. */
class ReplayDetected extends Error {}

/**
 * Rotates a refresh token.
 *
 * Normal path: atomically claim the presented session (`revokedAt` null → set, reason ROTATED) and
 * issue exactly one successor, in one transaction.
 *
 * Grace retry: a refresh can complete on the server while its response never reaches the browser
 * (reload, navigation, dropped connection), leaving the browser holding the old cookie. The next
 * request would present a rotated token and be read as theft, revoking every session. So a token
 * rotated within `REFRESH_GRACE_SECONDS` may be presented ONCE more. That retry is claimed with a
 * single conditional UPDATE on `graceUsedAt` (one winner, ever), the unused successor is revoked
 * (REPLAY_GRACE) and one new successor is issued, so only one live token ever continues the chain.
 * The partial unique index "RefreshSession_one_live_child" makes a fork impossible in the database.
 *
 * Everything else that presents a revoked token is replay: all of the user's sessions are revoked.
 * That includes a token whose grace was already used, one rotated longer ago than the window, one
 * whose successor has already been used, a REPLAY_GRACE orphan, and anything revoked by logout,
 * an admin, a block, or before `revokedReason` existed.
 *
 * `guard` (e.g. "is the account still allowed to sign in?") runs before any successor is issued;
 * if it throws, the session is revoked as ACCOUNT_BLOCKED and the error is rethrown.
 */
export async function rotateRefreshToken(
  presentedToken: string,
  meta: SessionMeta = {},
  guard?: (userId: string) => Promise<void>,
): Promise<RotatedSession> {
  const matched = await findSessionByToken(presentedToken, { expiresAt: { gt: new Date() } });
  if (!matched) {
    throw new ApiError('UNAUTHORIZED', 'Invalid or expired refresh token');
  }

  const { token: newToken, data: successorData } = await buildSession(matched.userId, meta, matched.id);

  try {
    return await prisma.$transaction(async (tx) => {
      const now = new Date();
      let claimed = false;

      if (!matched.revokedAt) {
        const claim = await tx.refreshSession.updateMany({
          where: { id: matched.id, revokedAt: null },
          data: { revokedAt: now, rotatedAt: now, revokedReason: 'ROTATED' },
        });
        claimed = claim.count === 1;
      }

      if (!claimed) {
        // Someone else rotated it first, or it was already revoked: only a recent, never-graced
        // ROTATED token may continue, and only if its successor is still unused.
        const windowMs = env.refreshGraceSeconds * 1000;
        if (windowMs <= 0) throw new ReplayDetected();
        const graceClaim = await tx.refreshSession.updateMany({
          where: {
            id: matched.id,
            revokedReason: 'ROTATED',
            graceUsedAt: null,
            rotatedAt: { gte: new Date(now.getTime() - windowMs) },
          },
          data: { graceUsedAt: now },
        });
        if (graceClaim.count !== 1) throw new ReplayDetected();

        const live = await tx.refreshSession.findFirst({ where: { rotatedFromId: matched.id, revokedAt: null } });
        if (!live) throw new ReplayDetected(); // successor already used, rotated or revoked
        const orphan = await tx.refreshSession.updateMany({
          where: { id: live.id, revokedAt: null },
          data: { revokedAt: now, revokedReason: 'REPLAY_GRACE' },
        });
        if (orphan.count !== 1) throw new ReplayDetected();
      }

      const user = await tx.user.findUniqueOrThrow({
        where: { id: matched.userId },
        include: { roles: { include: { role: true } } },
      });
      if (guard) await guard(user.id);

      await tx.refreshSession.create({ data: successorData });
      return { userId: user.id, roles: user.roles.map((ur) => ur.role.key), token: newToken };
    });
  } catch (err) {
    if (err instanceof ReplayDetected) {
      await revokeAllRefreshTokens(matched.userId, prisma, 'REPLAY_DETECTED');
      throw new ApiError('UNAUTHORIZED', 'Refresh token replay detected; all sessions revoked');
    }
    if (err instanceof ApiError && guard) {
      // The guard refused (blocked account): don't leave the user's sessions live.
      await revokeAllRefreshTokens(matched.userId, prisma, 'ACCOUNT_BLOCKED');
    }
    throw err;
  }
}

export async function revokeRefreshToken(presentedToken: string): Promise<void> {
  const matched = await findSessionByToken(presentedToken, { revokedAt: null });
  if (!matched) return;
  await prisma.refreshSession.updateMany({
    where: { id: matched.id, revokedAt: null },
    data: { revokedAt: new Date(), revokedReason: 'LOGOUT' },
  });
}

/** Pass a transaction client to revoke inside a caller's transaction. `reason` says why: a user
 *  signing out everywhere (LOGOUT), an admin or the system (ADMIN_REVOKE), a block, or replay.
 *  None of these can ever be granted a grace retry. */
export async function revokeAllRefreshTokens(
  userId: string,
  client: Client = prisma,
  reason: RefreshRevokeReason = 'ADMIN_REVOKE',
): Promise<void> {
  await client.refreshSession.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date(), revokedReason: reason },
  });
}
