import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('axios', () => {
  const get = vi.fn();
  const isAxiosError = vi.fn();
  return { default: { get, isAxiosError }, get, isAxiosError };
});

vi.mock('../../config/env', () => ({ env: { googleMapsApiKey: 'test-key' } }));

import axios from 'axios';
import { autocomplete, placeDetails, reverseGeocode, geocodeAddress } from './googlePlaces.provider';

const mockGet = vi.mocked(axios.get);
const mockIsAxiosError = vi.mocked(axios.isAxiosError);

beforeEach(() => {
  vi.clearAllMocks();
  mockIsAxiosError.mockImplementation((e: unknown) => Boolean(e && typeof e === 'object' && 'isAxiosError' in e));
});

describe('autocomplete', () => {
  it('maps predictions to {placeId, primary, secondary} and biases by location when coordinates are given', async () => {
    mockGet.mockResolvedValueOnce({
      data: {
        status: 'OK',
        predictions: [
          { place_id: 'p1', description: 'Pune, Maharashtra', structured_formatting: { main_text: 'Pune', secondary_text: 'Maharashtra' } },
        ],
      },
    });

    const result = await autocomplete({ query: 'Pun', sessionToken: 'tok-1', latitude: 18.5, longitude: 73.8 });

    expect(result).toEqual([{ placeId: 'p1', primary: 'Pune', secondary: 'Maharashtra' }]);
    const [, params] = mockGet.mock.calls[0];
    expect(params?.params).toMatchObject({ input: 'Pun', key: 'test-key', sessiontoken: 'tok-1', components: 'country:in', location: '18.5,73.8' });
  });

  it('falls back to description when structured_formatting is missing', async () => {
    mockGet.mockResolvedValueOnce({ data: { status: 'OK', predictions: [{ place_id: 'p1', description: 'Pune' }] } });
    const result = await autocomplete({ query: 'Pun', sessionToken: 'tok-1' });
    expect(result).toEqual([{ placeId: 'p1', primary: 'Pune', secondary: '' }]);
  });

  it('returns an empty list on ZERO_RESULTS (not a failure)', async () => {
    mockGet.mockResolvedValueOnce({ data: { status: 'ZERO_RESULTS', predictions: [] } });
    expect(await autocomplete({ query: 'zzz', sessionToken: 'tok-1' })).toEqual([]);
  });
});

describe('placeDetails', () => {
  it('extracts coordinates, city and state from address_components', async () => {
    mockGet.mockResolvedValueOnce({
      data: {
        status: 'OK',
        result: {
          formatted_address: 'Pune, Maharashtra, India',
          geometry: { location: { lat: 18.5204, lng: 73.8567 } },
          address_components: [
            { long_name: 'Pune', types: ['locality'] },
            { long_name: 'Maharashtra', types: ['administrative_area_level_1'] },
          ],
        },
      },
    });

    const result = await placeDetails({ placeId: 'p1', sessionToken: 'tok-1' });

    expect(result).toEqual({ label: 'Pune, Maharashtra, India', latitude: 18.5204, longitude: 73.8567, city: 'Pune', state: 'Maharashtra' });
  });

  it('returns null on ZERO_RESULTS', async () => {
    mockGet.mockResolvedValueOnce({ data: { status: 'ZERO_RESULTS' } });
    expect(await placeDetails({ placeId: 'missing', sessionToken: 'tok-1' })).toBeNull();
  });
});

describe('reverseGeocode', () => {
  it('extracts label, city and state from the first result', async () => {
    mockGet.mockResolvedValueOnce({
      data: {
        status: 'OK',
        results: [
          {
            formatted_address: 'Pune, Maharashtra, India',
            address_components: [
              { long_name: 'Pune', types: ['locality'] },
              { long_name: 'Maharashtra', types: ['administrative_area_level_1'] },
            ],
          },
        ],
      },
    });
    const result = await reverseGeocode({ latitude: 18.52, longitude: 73.86 });
    expect(result).toEqual({ label: 'Pune, Maharashtra, India', city: 'Pune', state: 'Maharashtra' });
  });

  it('returns null on ZERO_RESULTS', async () => {
    mockGet.mockResolvedValueOnce({ data: { status: 'ZERO_RESULTS', results: [] } });
    expect(await reverseGeocode({ latitude: 0, longitude: 0 })).toBeNull();
  });
});

describe('geocodeAddress', () => {
  it('returns the first result coordinates', async () => {
    mockGet.mockResolvedValueOnce({ data: { status: 'OK', results: [{ geometry: { location: { lat: 18.5, lng: 73.8 } } }] } });
    expect(await geocodeAddress('123 Main St, Pune, Maharashtra, 411001')).toEqual({ latitude: 18.5, longitude: 73.8 });
  });
});

describe('Google and network failures never leak the API key', () => {
  it('throws UPSTREAM_ERROR on a non-OK/ZERO_RESULTS status, logging but never returning the key', async () => {
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    mockGet.mockResolvedValueOnce({ data: { status: 'REQUEST_DENIED', error_message: 'bad key' } });

    await expect(autocomplete({ query: 'Pune', sessionToken: 'tok-1' })).rejects.toMatchObject({ code: 'UPSTREAM_ERROR' });
    const loggedText = errSpy.mock.calls.map((c) => c.join(' ')).join('\n');
    expect(loggedText).not.toContain('test-key');
    errSpy.mockRestore();
  });

  it('throws UPSTREAM_ERROR on a network/axios error', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    mockGet.mockRejectedValueOnce(Object.assign(new Error('timeout'), { isAxiosError: true }));

    await expect(reverseGeocode({ latitude: 1, longitude: 1 })).rejects.toMatchObject({ code: 'UPSTREAM_ERROR' });
    vi.restoreAllMocks();
  });

  it('throws UPSTREAM_ERROR immediately when GOOGLE_MAPS_API_KEY is unset, with no network call', async () => {
    vi.doMock('../../config/env', () => ({ env: { googleMapsApiKey: '' } }));
    vi.resetModules();
    const { autocomplete: autocompleteNoKey } = await import('./googlePlaces.provider');
    const axiosNoKey = (await import('axios')).default;

    await expect(autocompleteNoKey({ query: 'Pune', sessionToken: 'tok-1' })).rejects.toMatchObject({ code: 'UPSTREAM_ERROR' });
    expect(axiosNoKey.get).not.toHaveBeenCalled();
  });
});
