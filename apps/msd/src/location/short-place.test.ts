import { describe, it, expect } from 'vitest';
import { shortPlaceName } from './short-place';

describe('shortPlaceName', () => {
  it('gives "locality, city" from a full geocoded address', () => {
    expect(
      shortPlaceName({ label: 'Rajasthan University Campus, Talwandi, Jaipur, Rajasthan 302004, India', city: 'Jaipur' }),
    ).toBe('Talwandi, Jaipur');
  });

  it('gives the city when it is the first part, has no locality, or the locality is a code', () => {
    expect(shortPlaceName({ label: 'Jaipur, Rajasthan, India', city: 'Jaipur' })).toBe('Jaipur');
    expect(shortPlaceName({ label: null, city: 'Jaipur' })).toBe('Jaipur');
    expect(shortPlaceName({ label: '302004, Jaipur, India', city: 'jaipur' })).toBe('jaipur');
  });

  it('falls back to the label’s first part, then null', () => {
    expect(shortPlaceName({ label: 'Sector 5, Somewhere', city: null })).toBe('Sector 5');
    expect(shortPlaceName({ label: null, city: null })).toBeNull();
    expect(shortPlaceName({})).toBeNull();
  });
});
