import request from 'supertest';
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Same boundary mocks as rbac.routes.test.ts: real Express app + real services, mocked Prisma.
vi.mock('../lib/prisma', async () => {
  const { createPrismaMock } = await import('../test-utils/prisma-mock');
  return { prisma: createPrismaMock() };
});
vi.mock('../services/permission-resolver.service', () => ({
  resolveGrantedPermissionKeys: vi.fn(),
  resolveGrantedPermissions: vi.fn(),
  invalidatePermissionCache: vi.fn(),
  isSuperAdminRoleSet: vi.fn().mockResolvedValue(false),
}));
// createMember sends a welcome notice: never reach a real provider.
vi.mock('../services/member-notice.service', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../services/member-notice.service')>()),
  sendMemberNotice: vi.fn().mockResolvedValue({ email: false, sms: false }),
}));

import app from '../app';
import { prisma } from '../lib/prisma';
import { resolveGrantedPermissionKeys, resolveGrantedPermissions, isSuperAdminRoleSet } from '../services/permission-resolver.service';
import { bearerFor } from '../test-utils/auth-test-utils';

const resolveMock = vi.mocked(resolveGrantedPermissionKeys);
const prismaMock = vi.mocked(prisma, true) as any;

const ADMIN_ID = 'de770a11-3dce-4c98-b6e6-3c36e0aa0bb7';
const VENDOR_ROLE_ID = '746d394b-7760-461a-8d4b-28d0e1c532f9';
const STAFF_ROLE_ID = '63710a3e-a748-4972-89db-503e9a6b1137';
const NEW_USER_ID = '10d84f13-138d-47bb-9cae-d5a4f9ee5693';

const role = (key: string, name: string, isSuperAdmin = false) => ({ id: `${key}-id`, key, name, isSuperAdmin });
const row = (id: string, roles: ReturnType<typeof role>[], extra: Record<string, unknown> = {}) => ({
  id,
  name: id,
  email: `${id}@example.com`,
  phone: null,
  status: 'active',
  lastLoginAt: null,
  roleConflict: false,
  vendorProfile: null,
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
  roles: roles.map((r) => ({ role: r })),
  ...extra,
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(resolveGrantedPermissions).mockResolvedValue({ keys: [], scopes: {} });
  vi.mocked(isSuperAdminRoleSet).mockResolvedValue(false);
});

describe('GET /rbac/users — the directory lists every kind of user', () => {
  const get = (qs = '') =>
    request(app).get(`/api/v1/rbac/users${qs}`).set('Authorization', bearerFor({ sub: ADMIN_ID, roles: ['admin'] }));

  it('is no longer limited to staff: no staff-only, vendor-owner or role-conflict restriction in the query', async () => {
    resolveMock.mockResolvedValue(['rbac.users:view']);
    prismaMock.user.findMany.mockResolvedValue([]);
    prismaMock.user.count.mockResolvedValue(0);
    await get();
    const { where } = prismaMock.user.findMany.mock.calls[0][0];
    expect(where.deletedAt).toBeNull();
    expect(JSON.stringify(where)).not.toContain('vendorProfile');
    expect(JSON.stringify(where)).not.toContain('roleConflict');
    expect(JSON.stringify(where)).not.toContain('"not":"customer"');
    expect(JSON.stringify(where)).not.toContain('"in":["member"');
  });

  it('returns customers, vendors, staff and super admins together for a Super Admin viewer', async () => {
    resolveMock.mockResolvedValue(['rbac.users:view']);
    vi.mocked(isSuperAdminRoleSet).mockResolvedValue(true);
    prismaMock.user.findMany.mockResolvedValue([
      row('staff', [role('sales', 'Sales')]),
      row('vendor', [role('member', 'Vendor')], { vendorProfile: { id: 'vendor-profile-1' } }),
      row('customer', [role('customer', 'Customer')]),
      row('boss', [role('super_admin', 'Super Admin', true)]),
    ]);
    prismaMock.user.count.mockResolvedValue(4);
    const res = await get();
    expect(res.status).toBe(200);
    expect(res.body.meta.total).toBe(4);
    const byId = Object.fromEntries(res.body.data.map((u: any) => [u.id, u]));
    expect(Object.keys(byId)).toEqual(['staff', 'vendor', 'customer', 'boss']);
    // Only internal staff are editable from User Management; the rest are listed, not managed here.
    expect(byId.staff.manageable).toBe(true);
    expect(byId.vendor.manageable).toBe(false);
    expect(byId.vendor.vendorId).toBe('vendor-profile-1');
    expect(byId.customer.manageable).toBe(false);
    expect(byId.boss.manageable).toBe(false);
    // A Super Admin may see login activity; the flag lets the table say so honestly.
    expect(byId.staff.lastLoginVisible).toBe(true);
  });

  it('hides Super Admin accounts from a viewer who is not a Super Admin', async () => {
    resolveMock.mockResolvedValue(['rbac.users:view']);
    prismaMock.user.findMany.mockResolvedValue([]);
    prismaMock.user.count.mockResolvedValue(0);
    await get();
    expect(prismaMock.user.findMany.mock.calls[0][0].where.AND).toEqual(
      expect.arrayContaining([{ roles: { none: { role: { isSuperAdmin: true } } } }]),
    );
  });

  it('applies role, status and search to BOTH the page query and the total', async () => {
    resolveMock.mockResolvedValue(['rbac.users:view']);
    prismaMock.user.findMany.mockResolvedValue([]);
    prismaMock.user.count.mockResolvedValue(0);
    await get('?roleKey=member&status=blocked&search=asha&page=2&pageSize=5');
    const page = prismaMock.user.findMany.mock.calls[0][0];
    const count = prismaMock.user.count.mock.calls[0][0];
    expect(count.where).toEqual(page.where);
    expect(page.where.AND).toEqual(
      expect.arrayContaining([
        { roles: { some: { role: { key: 'member' } } } },
        { status: 'blocked' },
        expect.objectContaining({ OR: expect.any(Array) }),
      ]),
    );
    expect(page.skip).toBe(5);
    expect(page.take).toBe(5);
  });

  it('rejects an unknown status value', async () => {
    resolveMock.mockResolvedValue(['rbac.users:view']);
    expect((await get('?status=banana')).status).toBe(422);
  });

  it('still requires rbac.users:view', async () => {
    resolveMock.mockResolvedValue([]);
    expect((await get()).status).toBe(403);
  });
});

describe('POST /rbac/users — Vendor role creates the linked Vendor profile', () => {
  const post = (body: object) =>
    request(app).post('/api/v1/rbac/users').set('Authorization', bearerFor({ sub: ADMIN_ID, roles: ['admin'] })).send(body);

  beforeEach(() => {
    resolveMock.mockResolvedValue(['rbac.users:create']);
    prismaMock.role.findUnique.mockResolvedValue({ id: VENDOR_ROLE_ID, key: 'member', name: 'Vendor', isActive: true, isSuperAdmin: false });
    prismaMock.user.create.mockResolvedValue({ id: NEW_USER_ID });
    prismaMock.userRole.upsert.mockResolvedValue({});
    prismaMock.member.create.mockImplementation(({ data }: { data: Record<string, unknown> }) => Promise.resolve({ ...data }));
    prismaMock.member.update.mockResolvedValue({});
    prismaMock.member.findUnique.mockResolvedValue(null); // slug is free
  });

  it('creates the owner User, grants the Vendor role and creates the Vendor row linked to that User', async () => {
    prismaMock.user.findFirst
      .mockResolvedValueOnce(null) // email free
      .mockResolvedValueOnce(null) // phone free
      .mockResolvedValue(row(NEW_USER_ID, [role('member', 'Vendor')])); // reloaded owner
    const res = await post({ name: 'Asha Rao', email: 'asha@example.com', phone: '9222222222', roleId: VENDOR_ROLE_ID });
    expect(res.status).toBe(201);
    expect(prismaMock.user.create).toHaveBeenCalledWith({
      data: { name: 'Asha Rao', email: 'asha@example.com', phone: '+919222222222' },
    });
    expect(prismaMock.userRole.upsert).toHaveBeenCalledTimes(1);
    expect(prismaMock.member.create).toHaveBeenCalledTimes(1);
    expect(prismaMock.member.create.mock.calls[0][0].data).toMatchObject({
      ownerUserId: NEW_USER_ID,
      ownerFirstName: 'Asha',
      ownerLastName: 'Rao',
    });
    expect(res.body.data.id).toBe(NEW_USER_ID);
  });

  it('needs both an email and a phone for a Vendor and creates nothing otherwise', async () => {
    const res = await post({ name: 'Asha Rao', email: 'asha@example.com', roleId: VENDOR_ROLE_ID });
    expect(res.status).toBe(422);
    expect(prismaMock.user.create).not.toHaveBeenCalled();
    expect(prismaMock.member.create).not.toHaveBeenCalled();
  });

  it('answers 409 and creates nothing when the email already belongs to someone', async () => {
    prismaMock.user.findFirst.mockResolvedValueOnce({ id: 'someone' }).mockResolvedValueOnce(null);
    const res = await post({ name: 'Asha Rao', email: 'asha@example.com', phone: '9222222222', roleId: VENDOR_ROLE_ID });
    expect(res.status).toBe(409);
    expect(prismaMock.user.create).not.toHaveBeenCalled();
    expect(prismaMock.member.create).not.toHaveBeenCalled();
  });

  it('keeps the ordinary staff-role path unchanged: no Vendor row is created', async () => {
    prismaMock.role.findUnique.mockResolvedValue({ id: STAFF_ROLE_ID, key: 'sales', name: 'Sales', isActive: true, isSuperAdmin: false });
    prismaMock.user.create.mockImplementation(({ data }: { data: Record<string, unknown> }) =>
      Promise.resolve({ id: NEW_USER_ID, status: 'active', lastLoginAt: null, createdAt: new Date(), updatedAt: new Date(), phone: null, email: null, ...data, roles: [] }),
    );
    const res = await post({ name: 'Sam Sales', email: 'sam@example.com', roleId: STAFF_ROLE_ID });
    expect(res.status).toBe(201);
    expect(prismaMock.member.create).not.toHaveBeenCalled();
  });
});

describe('GET /rbac/users/summary — real counts for the summary row', () => {
  const get = () => request(app).get('/api/v1/rbac/users/summary').set('Authorization', bearerFor({ sub: ADMIN_ID, roles: ['admin'] }));

  it('returns total, active, inactive and blocked from one grouped query', async () => {
    resolveMock.mockResolvedValue(['rbac.users:view']);
    prismaMock.user.groupBy.mockResolvedValue([
      { status: 'active', _count: { _all: 9 } },
      { status: 'blocked', _count: { _all: 1 } },
    ]);
    const res = await get();
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ total: 10, active: 9, inactive: 0, blocked: 1 });
    expect(prismaMock.user.groupBy).toHaveBeenCalledTimes(1);
  });

  it('counts the same people the list shows: deleted users out, Super Admins out for a non-Super-Admin', async () => {
    resolveMock.mockResolvedValue(['rbac.users:view']);
    prismaMock.user.groupBy.mockResolvedValue([]);
    await get();
    expect(prismaMock.user.groupBy.mock.calls[0][0].where).toEqual({
      deletedAt: null,
      roles: { none: { role: { isSuperAdmin: true } } },
    });
  });

  it('includes Super Admins for a Super Admin viewer', async () => {
    resolveMock.mockResolvedValue(['rbac.users:view']);
    vi.mocked(isSuperAdminRoleSet).mockResolvedValue(true);
    prismaMock.user.groupBy.mockResolvedValue([]);
    await get();
    expect(prismaMock.user.groupBy.mock.calls[0][0].where).toEqual({ deletedAt: null });
  });

  it('needs rbac.users:view and is not mistaken for a user id', async () => {
    resolveMock.mockResolvedValue([]);
    expect((await get()).status).toBe(403);
  });
});
