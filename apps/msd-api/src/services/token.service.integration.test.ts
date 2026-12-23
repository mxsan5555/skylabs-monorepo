/**
 * Refresh-token rotation + grace retry, against REAL Postgres (atomic claims, the partial unique
 * index and concurrency cannot be proven with the Prisma mock).
 *
 * Opt in:  TOKEN_IT_DATABASE_URL=postgresql://…/<local db> npx vitest run \
 *            apps/msd-api/src/services/token.service.integration.test.ts --config apps/msd-api/vite.config.ts
 * Never point it at a shared or production database. Every user it creates is tagged
 * `zz-audit-token-it-…@test.local` and deleted in afterAll (sessions go with them, by cascade).
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaClient } from '../generated/prisma-client';
import { env } from '../config/env';
import { ApiError } from '../lib/http';
import { issueRefreshSession, revokeAllRefreshTokens, revokeRefreshToken, rotateRefreshToken } from './token.service';

const URL = process.env.TOKEN_IT_DATABASE_URL;

vi.mock('../lib/prisma', async () => {
  const { PrismaClient } = await import('../generated/prisma-client');
  return { prisma: new PrismaClient({ datasourceUrl: process.env.TOKEN_IT_DATABASE_URL }) };
});

const suite = URL ? describe : describe.skip;

suite('refresh token rotation + grace (real Postgres)', () => {
  let prisma: PrismaClient;
  const userIds: string[] = [];
  const GRACE = 15;

  beforeAll(async () => {
    prisma = (await import('../lib/prisma')).prisma;
  });

  beforeEach(() => {
    env.refreshGraceSeconds = GRACE;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.$disconnect();
  });

  async function freshUser() {
    const tag = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const user = await prisma.user.create({ data: { name: 'ZZ-AUDIT token it', email: `zz-audit-token-it-${tag}@test.local` } });
    userIds.push(user.id);
    return user.id;
  }
  const live = (userId: string) => prisma.refreshSession.count({ where: { userId, revokedAt: null } });
  const sessionOf = async (userId: string) => prisma.refreshSession.findMany({ where: { userId }, orderBy: { createdAt: 'asc' } });
  const liveChildren = (parentId: string) => prisma.refreshSession.count({ where: { rotatedFromId: parentId, revokedAt: null } });
  const lookup = async (userId: string, reason: string) => (await sessionOf(userId)).find((s) => s.revokedReason === reason);
  const expect401 = (p: Promise<unknown>) => expect(p).rejects.toMatchObject({ code: 'UNAUTHORIZED' });
  const ageRotation = (id: string, seconds: number) => prisma.refreshSession.update({ where: { id }, data: { rotatedAt: new Date(Date.now() - seconds * 1000) } });

  it('1. normal rotation: old is ROTATED, exactly one live child points at it', async () => {
    const u = await freshUser();
    const t0 = await issueRefreshSession(u);
    const r = await rotateRefreshToken(t0);
    expect(r.userId).toBe(u);
    const rows = await sessionOf(u);
    const old = rows.find((s) => s.revokedReason === 'ROTATED')!;
    expect(old.rotatedAt).toBeTruthy();
    expect(old.graceUsedAt).toBeNull();
    expect(await liveChildren(old.id)).toBe(1);
    expect(await live(u)).toBe(1);
  });

  it('2. grace retry within the window: new token, orphan marked REPLAY_GRACE, one live session', async () => {
    const u = await freshUser();
    const t0 = await issueRefreshSession(u);
    await rotateRefreshToken(t0); // response "lost"
    const retry = await rotateRefreshToken(t0);
    expect(retry.token).toBeTruthy();
    const old = (await lookup(u, 'ROTATED'))!;
    expect(old.graceUsedAt).toBeTruthy();
    expect(await lookup(u, 'REPLAY_GRACE')).toBeTruthy();
    expect(await live(u)).toBe(1);
    expect(await liveChildren(old.id)).toBe(1);
  });

  it('3. window boundary: 14s ago still works, 16s ago is replay and revokes everything', async () => {
    const u = await freshUser();
    const t0 = await issueRefreshSession(u);
    await rotateRefreshToken(t0);
    const old = (await lookup(u, 'ROTATED'))!;
    await ageRotation(old.id, GRACE - 1);
    await expect(rotateRefreshToken(t0)).resolves.toBeTruthy();

    const u2 = await freshUser();
    const a0 = await issueRefreshSession(u2);
    await rotateRefreshToken(a0);
    await ageRotation((await lookup(u2, 'ROTATED'))!.id, GRACE + 1);
    await expect401(rotateRefreshToken(a0));
    expect(await live(u2)).toBe(0);
    expect(await lookup(u2, 'REPLAY_DETECTED')).toBeTruthy();
  });

  it('4. a second grace use of the same old token is replay and revokes everything', async () => {
    const u = await freshUser();
    const t0 = await issueRefreshSession(u);
    await rotateRefreshToken(t0);
    await rotateRefreshToken(t0); // the one grace retry
    await expect401(rotateRefreshToken(t0));
    expect(await live(u)).toBe(0);
  });

  it('5. the token issued by a grace retry rotates normally afterwards', async () => {
    const u = await freshUser();
    const t0 = await issueRefreshSession(u);
    await rotateRefreshToken(t0);
    const graced = await rotateRefreshToken(t0);
    const next = await rotateRefreshToken(graced.token);
    expect(next.token).toBeTruthy();
    expect(await live(u)).toBe(1);
  });

  it('6. the orphaned successor (REPLAY_GRACE) is replay when presented', async () => {
    const u = await freshUser();
    const t0 = await issueRefreshSession(u);
    const lost = await rotateRefreshToken(t0); // the token whose response never arrived
    await rotateRefreshToken(t0); // grace retry revokes `lost`
    await expect401(rotateRefreshToken(lost.token));
    expect(await live(u)).toBe(0);
  });

  it('7. stolen old token presented after the real client advanced is replay, even inside the window', async () => {
    const u = await freshUser();
    const t0 = await issueRefreshSession(u);
    const t1 = await rotateRefreshToken(t0);
    await rotateRefreshToken(t1.token); // the real client moved on, so t0\'s successor is used
    await expect401(rotateRefreshToken(t0));
    expect(await live(u)).toBe(0);
  });

  it('8. attacker first inside the window, then the legitimate retry: both end up signed out', async () => {
    const u = await freshUser();
    const t0 = await issueRefreshSession(u);
    await rotateRefreshToken(t0); // legit refresh, response lost
    const attacker = await rotateRefreshToken(t0); // attacker uses the stolen cookie first
    await expect401(rotateRefreshToken(t0)); // legit retry is refused
    expect(await live(u)).toBe(0); // so the attacker's token died too
    await expect401(rotateRefreshToken(attacker.token));
  });

  it('9. two concurrent grace retries: exactly one wins, never two live children', async () => {
    const u = await freshUser();
    const t0 = await issueRefreshSession(u);
    await rotateRefreshToken(t0);
    const old = (await lookup(u, 'ROTATED'))!;
    const results = await Promise.allSettled([rotateRefreshToken(t0), rotateRefreshToken(t0)]);
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const lost = results.find((r) => r.status === 'rejected') as PromiseRejectedResult;
    expect(lost.reason).toBeInstanceOf(ApiError);
    expect(await liveChildren(old.id)).toBeLessThanOrEqual(1);
    expect(await live(u)).toBeLessThanOrEqual(1);
  });

  it('10. two concurrent normal rotations of one live token never leave two live sessions', async () => {
    const u = await freshUser();
    const t0 = await issueRefreshSession(u);
    await Promise.allSettled([rotateRefreshToken(t0), rotateRefreshToken(t0)]);
    const root = (await sessionOf(u)).find((s) => !s.rotatedFromId)!;
    expect(await liveChildren(root.id)).toBeLessThanOrEqual(1);
    expect(await live(u)).toBeLessThanOrEqual(1);
  });

  it('11. logout: the token and every other session stay dead, no grace even inside the window', async () => {
    const u = await freshUser();
    const a = await issueRefreshSession(u);
    const b = await issueRefreshSession(u);
    await revokeRefreshToken(a);
    expect((await lookup(u, 'LOGOUT'))!.rotatedAt).toBeNull();
    await expect401(rotateRefreshToken(a));
    expect(await live(u)).toBe(0); // replay of a logged-out token revokes the device that is still live
    await expect401(rotateRefreshToken(b));
  });

  it('12. admin revoke-all: reuse is refused, no grace', async () => {
    const u = await freshUser();
    const a = await issueRefreshSession(u);
    await revokeAllRefreshTokens(u);
    expect((await sessionOf(u))[0].revokedReason).toBe('ADMIN_REVOKE');
    await expect401(rotateRefreshToken(a));
  });

  it('13. an account blocked during the retry: refused, no successor, sessions revoked as ACCOUNT_BLOCKED', async () => {
    const u = await freshUser();
    const t0 = await issueRefreshSession(u);
    await rotateRefreshToken(t0);
    const guard = async () => {
      throw new ApiError('FORBIDDEN', 'This account has been disabled.');
    };
    await expect(rotateRefreshToken(t0, {}, guard)).rejects.toMatchObject({ code: 'FORBIDDEN' });
    expect(await live(u)).toBe(0);
    expect(await lookup(u, 'ACCOUNT_BLOCKED')).toBeTruthy();
  });

  it('14. an expired token is refused and does not revoke the user\'s other sessions', async () => {
    const u = await freshUser();
    const expired = await issueRefreshSession(u);
    const other = await issueRefreshSession(u);
    const rows = await sessionOf(u);
    await prisma.refreshSession.update({ where: { id: rows[0].id }, data: { expiresAt: new Date(Date.now() - 1000) } });
    await expect401(rotateRefreshToken(expired));
    expect(await live(u)).toBe(2);
    await expect(rotateRefreshToken(other)).resolves.toBeTruthy();
  });

  it('15. REFRESH_GRACE_SECONDS=0 keeps the old behaviour: any reuse is replay', async () => {
    env.refreshGraceSeconds = 0;
    const u = await freshUser();
    const t0 = await issueRefreshSession(u);
    await rotateRefreshToken(t0);
    await expect401(rotateRefreshToken(t0));
    expect(await live(u)).toBe(0);
  });

  it('16. a legacy revoked row (no revokedReason) is never graced', async () => {
    const u = await freshUser();
    const t0 = await issueRefreshSession(u);
    await prisma.refreshSession.updateMany({ where: { userId: u }, data: { revokedAt: new Date(Date.now() - 1000), rotatedAt: new Date() } });
    await expect401(rotateRefreshToken(t0));
  });

  it('17. the database itself refuses a second live child of one session', async () => {
    const u = await freshUser();
    const t0 = await issueRefreshSession(u);
    await rotateRefreshToken(t0);
    const old = (await lookup(u, 'ROTATED'))!;
    const child = (await sessionOf(u)).find((s) => s.rotatedFromId === old.id)!;
    await expect(
      prisma.refreshSession.create({
        data: { userId: u, hashedToken: `dup-${Date.now()}`, lookupHash: `dup-${Date.now()}`, expiresAt: new Date(Date.now() + 60_000), rotatedFromId: old.id },
      }),
    ).rejects.toMatchObject({ code: 'P2002' });
    expect(child.revokedAt).toBeNull();
  });
});
