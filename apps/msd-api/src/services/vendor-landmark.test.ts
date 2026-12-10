import { describe, expect, it } from 'vitest';
import { resolveLandmark } from './vendor-landmark';

describe('resolveLandmark (manual only)', () => {
  it('stores a typed landmark, trimmed, as manual', () => {
    expect(resolveLandmark({ input: { landmark: '  Near City Mall ' } })).toEqual({ landmark: 'Near City Mall', landmarkSource: 'manual' });
  });
  it('clears the landmark when it is emptied, and does not fill it back in', () => {
    expect(resolveLandmark({ input: { landmark: '' } })).toEqual({ landmark: null, landmarkSource: null });
    expect(resolveLandmark({ input: { landmark: null } })).toEqual({ landmark: null, landmarkSource: null });
    expect(resolveLandmark({ input: { landmark: '   ' } })).toEqual({ landmark: null, landmarkSource: null });
  });
  it('changes nothing when the update does not mention the landmark', () => {
    expect(resolveLandmark({ input: {} })).toEqual({});
  });
});
