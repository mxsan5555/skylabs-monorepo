import request from 'supertest';
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../lib/prisma', async () => {
  const { createPrismaMock } = await import('../test-utils/prisma-mock');
  return { prisma: createPrismaMock() };
});
vi.mock('../services/permission-resolver.service', () => ({
  resolveGrantedPermissionKeys: vi.fn(),
}));
vi.mock('../providers/maps/googleMapsUrlResolver.provider', () => ({ resolveGoogleMapsLocation: vi.fn() }));
vi.mock('../providers/maps/googlePlaces.provider', () => ({ geocodeAddress: vi.fn() }));

import app from '../app';
import { prisma } from '../lib/prisma';
import { resolveGrantedPermissionKeys } from '../services/permission-resolver.service';
import { resolveGoogleMapsLocation } from '../providers/maps/googleMapsUrlResolver.provider';
import { bearerFor } from '../test-utils/auth-test-utils';

const resolveMock = vi.mocked(resolveGrantedPermissionKeys);
const prismaMock = vi.mocked(prisma, true) as any;

const VENDOR_ID = 'a0000000-0000-4000-8000-000000000001';
const OWNER_ID = 'b0000000-0000-4000-8000-000000000002';

const vendorFixture = {
  id: VENDOR_ID,
  ownerUserId: OWNER_ID,
  businessName: 'Urban Glow',
  businessDescription: 'Old description',
  ownerFirstName: 'Asha',
  ownerLastName: 'Rao',
  ownerEmail: 'asha@example.com',
  ownerMobile: '+919222222222',
  mapLocationUrl: null,
  latitude: null,
  longitude: null,
  landmark: null,
  landmarkSource: null,
  status: 'ACTIVE',
};

const patch = (body: object) =>
  request(app).patch(`/api/v1/vendors/${VENDOR_ID}`).set('Authorization', bearerFor({ sub: 'admin-1', roles: ['admin'] })).send(body);

beforeEach(() => {
  vi.clearAllMocks();
  resolveMock.mockResolvedValue(['members:edit']);
  prismaMock.member.findUnique.mockResolvedValue(vendorFixture);
  prismaMock.member.update.mockImplementation(({ data }: { data: Record<string, unknown> }) => Promise.resolve({ ...vendorFixture, ...data }));
  prismaMock.user.findFirst.mockResolvedValue(null); // no email/phone clash
  // The auth middleware looks the caller up by id; the owner sync looks the owner up by id.
  prismaMock.user.findUnique.mockImplementation(({ where }: { where: { id: string } }) =>
    Promise.resolve(
      where.id === OWNER_ID
        ? { status: 'active', deletedAt: null, name: 'Asha Rao', email: 'asha@example.com', phone: '+919222222222' }
        : { status: 'active', deletedAt: null },
    ),
  );
  prismaMock.user.update.mockResolvedValue({});
});

describe('PATCH /vendors/:id keeps the linked owner User in step (what User Management shows)', () => {
  it('writes the new name, email and phone to the owner User — and only that User', async () => {
    const res = await patch({ ownerFirstName: 'Meera', ownerLastName: 'Iyer', ownerEmail: 'meera@example.com', ownerMobile: '9333333333' });
    expect(res.status).toBe(200);
    expect(prismaMock.user.update).toHaveBeenCalledTimes(1);
    expect(prismaMock.user.update).toHaveBeenCalledWith({
      where: { id: OWNER_ID },
      data: { name: 'Meera Iyer', email: 'meera@example.com', phone: '+919333333333' },
    });
  });

  it('changing only the phone leaves the User name and email untouched', async () => {
    await patch({ ownerMobile: '9333333333' });
    expect(prismaMock.user.update).toHaveBeenCalledWith({ where: { id: OWNER_ID }, data: { phone: '+919333333333' } });
  });

  it('does not touch the User at all for a business-only edit', async () => {
    const res = await patch({ businessDescription: 'New description' });
    expect(res.status).toBe(200);
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });

  it('409s and changes nothing when the new email belongs to a different User', async () => {
    prismaMock.user.findFirst.mockResolvedValue({ id: 'someone-else' });
    const res = await patch({ ownerEmail: 'taken@example.com' });
    expect(res.status).toBe(409);
    expect(prismaMock.user.update).not.toHaveBeenCalled();
    expect(prismaMock.member.update).not.toHaveBeenCalled();
  });

  it('looks for a clash among OTHER users only, so re-saving the same email is not a conflict', async () => {
    await patch({ ownerEmail: 'asha@example.com' });
    expect(prismaMock.user.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ id: { not: OWNER_ID } }) }),
    );
  });
});

describe('PATCH /vendors/:id — clearing an optional field', () => {
  it('accepts "" and saves it, so the old value is really gone', async () => {
    const res = await patch({ businessDescription: '' });
    expect(res.status).toBe(200);
    expect(prismaMock.member.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ businessDescription: '' }) }),
    );
  });

  it('a field left out of the request is not in the update, so it cannot be overwritten', async () => {
    await patch({ businessName: 'Urban Glow Spa' });
    const { data } = prismaMock.member.update.mock.calls[0][0];
    expect(data).not.toHaveProperty('businessDescription');
    expect(data).not.toHaveProperty('ownerEmail');
  });
});

describe('PATCH /vendors/:id — nearby landmark', () => {
  it('saves a typed landmark as manual', async () => {
    await patch({ landmark: 'Near City Mall' });
    expect(prismaMock.member.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ landmark: 'Near City Mall', landmarkSource: 'manual' }) }),
    );
  });

  it('never looks a landmark up: a map link alone leaves it untouched', async () => {
    vi.mocked(resolveGoogleMapsLocation).mockResolvedValue({ latitude: 28.63, longitude: 77.21 } as never);
    const res = await patch({ mapLocationUrl: 'https://maps.app.goo.gl/abc' });
    expect(res.status).toBe(200);
    const data = prismaMock.member.update.mock.calls[0][0].data;
    expect(data).not.toHaveProperty('landmark');
    expect(data).not.toHaveProperty('landmarkSource');
  });

  it('rejects a client-supplied landmarkSource', async () => {
    expect((await patch({ landmark: 'X', landmarkSource: 'google' })).status).toBe(422);
  });
});

const OTHER_VENDOR_ID = 'c0000000-0000-4000-8000-000000000003';
const OTHER_OWNER_ID = 'd0000000-0000-4000-8000-000000000004';
const asOwner = () => bearerFor({ sub: OWNER_ID, roles: ['vendor'] });
const selfPatch = (body: object) => request(app).patch('/api/v1/vendors/me').set('Authorization', asOwner()).send(body);

describe('PATCH /vendors/me — a vendor editing their own account updates the login user too', () => {
  beforeEach(() => resolveMock.mockResolvedValue(['members:custom']));

  it('writes the new owner name, email and phone to the signed-in vendor own User', async () => {
    const res = await selfPatch({ ownerFirstName: 'Meera', ownerLastName: 'Iyer', ownerEmail: 'meera@example.com', ownerMobile: '9333333333' });
    expect(res.status).toBe(200);
    expect(prismaMock.user.update).toHaveBeenCalledTimes(1);
    expect(prismaMock.user.update).toHaveBeenCalledWith({
      where: { id: OWNER_ID },
      data: { name: 'Meera Iyer', email: 'meera@example.com', phone: '+919333333333' },
    });
    expect(prismaMock.member.update).toHaveBeenCalledWith(expect.objectContaining({ where: { id: VENDOR_ID } }));
  });

  it('refuses an email or phone that belongs to another user, and changes nothing', async () => {
    prismaMock.user.findFirst.mockResolvedValue({ id: OTHER_OWNER_ID });
    const res = await selfPatch({ ownerEmail: 'taken@example.com' });
    expect(res.status).toBe(409);
    expect(prismaMock.user.update).not.toHaveBeenCalled();
    expect(prismaMock.member.update).not.toHaveBeenCalled();
  });

  it('a business-only edit leaves the login user alone', async () => {
    expect((await selfPatch({ businessDescription: 'Fresh text' })).status).toBe(200);
    expect(prismaMock.user.update).not.toHaveBeenCalled();
  });
});

describe('Vendor ownership — a vendor can only ever touch their own profile', () => {
  it('ignores an id or ownerUserId in the body: the target is always the own vendor of the caller', async () => {
    resolveMock.mockResolvedValue(['members:custom']);
    const res = await selfPatch({ id: OTHER_VENDOR_ID, ownerUserId: OTHER_OWNER_ID, businessDescription: 'x' });
    expect(res.status).toBe(200);
    expect(prismaMock.member.findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { ownerUserId: OWNER_ID } }));
    const call = prismaMock.member.update.mock.calls[0][0];
    expect(call.where).toEqual({ id: VENDOR_ID });
    expect(call.data).not.toHaveProperty('ownerUserId');
    expect(call.data).not.toHaveProperty('id');
  });

  it('does not let a vendor use the admin route to edit any vendor, including their own', async () => {
    resolveMock.mockResolvedValue(['members:custom']);
    for (const id of [VENDOR_ID, OTHER_VENDOR_ID]) {
      const res = await request(app).patch(`/api/v1/vendors/${id}`).set('Authorization', asOwner()).send({ businessDescription: 'x' });
      expect(res.status).toBe(403);
    }
    expect(prismaMock.member.update).not.toHaveBeenCalled();
  });

  it('does not let a vendor upload a logo for another vendor through the admin route', async () => {
    resolveMock.mockResolvedValue(['members:custom']);
    const res = await request(app).post(`/api/v1/vendors/${OTHER_VENDOR_ID}/images`).set('Authorization', asOwner());
    expect(res.status).toBe(403);
  });

  it('only lists own documents', async () => {
    resolveMock.mockResolvedValue(['members:custom']);
    prismaMock.memberDocument.findMany.mockResolvedValue([]);
    await request(app).get('/api/v1/vendors/me/kyc-documents').set('Authorization', asOwner());
    expect(prismaMock.member.findUnique).toHaveBeenCalledWith(expect.objectContaining({ where: { ownerUserId: OWNER_ID } }));
  });
});
