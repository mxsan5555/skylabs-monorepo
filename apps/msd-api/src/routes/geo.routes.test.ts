import request from 'supertest';
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../lib/prisma', async () => {
  const { createPrismaMock } = await import('../test-utils/prisma-mock');
  return { prisma: createPrismaMock() };
});

vi.mock('../services/geo.service', () => ({
  getAutocomplete: vi.fn(),
  getPlaceDetails: vi.fn(),
  getReverseGeocode: vi.fn(),
}));

import app from '../app';
import * as geoService from '../services/geo.service';
import { ApiError } from '../lib/http';

const getAutocompleteMock = vi.mocked(geoService.getAutocomplete);
const getPlaceDetailsMock = vi.mocked(geoService.getPlaceDetails);
const getReverseGeocodeMock = vi.mocked(geoService.getReverseGeocode);

beforeEach(() => {
  vi.clearAllMocks();
});

describe('GET /api/v1/geo/autocomplete', () => {
  it('returns predictions for a valid query', async () => {
    getAutocompleteMock.mockResolvedValue([{ placeId: 'p1', primary: 'Pune', secondary: 'Maharashtra' }]);
    const res = await request(app).get('/api/v1/geo/autocomplete').query({ q: 'Pun', sessionToken: 'tok-1' });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([{ placeId: 'p1', primary: 'Pune', secondary: 'Maharashtra' }]);
    expect(getAutocompleteMock).toHaveBeenCalledWith({ query: 'Pun', sessionToken: 'tok-1', latitude: undefined, longitude: undefined });
  });

  it('422s on a missing sessionToken', async () => {
    const res = await request(app).get('/api/v1/geo/autocomplete').query({ q: 'Pun' });
    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(getAutocompleteMock).not.toHaveBeenCalled();
  });

  it('422s on an out-of-range latitude', async () => {
    const res = await request(app).get('/api/v1/geo/autocomplete').query({ q: 'Pun', sessionToken: 'tok-1', latitude: '999', longitude: '73' });
    expect(res.status).toBe(422);
  });

  it('422s on an unknown query param (strict schema)', async () => {
    const res = await request(app).get('/api/v1/geo/autocomplete').query({ q: 'Pun', sessionToken: 'tok-1', extra: 'nope' });
    expect(res.status).toBe(422);
  });

  it('502s when the service throws UPSTREAM_ERROR (Google failure)', async () => {
    getAutocompleteMock.mockRejectedValue(new ApiError('UPSTREAM_ERROR', 'Location lookup is temporarily unavailable. Please try again.'));
    const res = await request(app).get('/api/v1/geo/autocomplete').query({ q: 'Pun', sessionToken: 'tok-1' });
    expect(res.status).toBe(502);
    expect(res.body.error.message).not.toMatch(/key/i);
  });
});

describe('GET /api/v1/geo/places/:placeId', () => {
  it('returns the place details', async () => {
    getPlaceDetailsMock.mockResolvedValue({ label: 'Pune, Maharashtra, India', latitude: 18.52, longitude: 73.86, city: 'Pune', state: 'Maharashtra' });
    const res = await request(app).get('/api/v1/geo/places/p1').query({ sessionToken: 'tok-1' });
    expect(res.status).toBe(200);
    expect(res.body.data.city).toBe('Pune');
    expect(getPlaceDetailsMock).toHaveBeenCalledWith({ placeId: 'p1', sessionToken: 'tok-1' });
  });

  it('404s when the place is not found', async () => {
    getPlaceDetailsMock.mockRejectedValue(new ApiError('NOT_FOUND', 'Place not found'));
    const res = await request(app).get('/api/v1/geo/places/missing').query({ sessionToken: 'tok-1' });
    expect(res.status).toBe(404);
  });

  it('422s on a missing sessionToken', async () => {
    const res = await request(app).get('/api/v1/geo/places/p1');
    expect(res.status).toBe(422);
  });
});

describe('GET /api/v1/geo/reverse', () => {
  it('returns the reverse-geocoded location', async () => {
    getReverseGeocodeMock.mockResolvedValue({ label: 'Pune, Maharashtra, India', city: 'Pune', state: 'Maharashtra' });
    const res = await request(app).get('/api/v1/geo/reverse').query({ latitude: '18.52', longitude: '73.86' });
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ label: 'Pune, Maharashtra, India', city: 'Pune', state: 'Maharashtra' });
  });

  it('422s on a missing longitude', async () => {
    const res = await request(app).get('/api/v1/geo/reverse').query({ latitude: '18.52' });
    expect(res.status).toBe(422);
  });
});

describe('/api/v1/geo/* rate limiting', () => {
  it('429s once the per-IP budget (default 30/min) is exhausted', async () => {
    getReverseGeocodeMock.mockResolvedValue({ label: 'Pune', city: 'Pune', state: 'Maharashtra' });
    let lastStatus = 0;
    for (let i = 0; i < 31; i++) {
      const res = await request(app).get('/api/v1/geo/reverse').query({ latitude: '18.52', longitude: '73.86' });
      lastStatus = res.status;
    }
    expect(lastStatus).toBe(429);
  });
});
