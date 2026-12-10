import { describe, expect, it } from 'vitest';
import { locationLabel, mapsUrl } from './vendor-list';

describe('locationLabel', () => {
  it('shows the address, then the landmark', () => {
    expect(locationLabel({ address: '12 Barakhamba Rd', city: 'New Delhi', state: 'Delhi', landmark: 'Rajiv Chowk Metro Station' })).toBe(
      '12 Barakhamba Rd, New Delhi, Delhi · Near Rajiv Chowk Metro Station',
    );
  });
  it('omits the landmark when a vendor has none', () => {
    expect(locationLabel({ address: '12 Barakhamba Rd', city: 'New Delhi', state: 'Delhi', landmark: null })).toBe('12 Barakhamba Rd, New Delhi, Delhi');
  });
  it('falls back to a plain message when nothing is saved', () => {
    expect(locationLabel({ address: undefined, city: undefined, state: undefined, landmark: undefined })).toBe('Address not added');
  });
});

describe('mapsUrl', () => {
  const none = { latitude: null, longitude: null, mapLocationUrl: undefined, address: '', city: '', state: '' };
  it('prefers the saved map link', () => {
    expect(mapsUrl({ ...none, mapLocationUrl: 'https://maps.app.goo.gl/x' })).toBe('https://maps.app.goo.gl/x');
  });
  it('builds a link from coordinates', () => {
    expect(mapsUrl({ ...none, latitude: 28.63, longitude: 77.21 })).toBe('https://www.google.com/maps/search/?api=1&query=28.63,77.21');
  });
  it('returns null with no location data', () => {
    expect(mapsUrl(none)).toBeNull();
  });
});
