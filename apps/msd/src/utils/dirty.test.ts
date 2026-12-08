import { describe, expect, it, vi } from 'vitest';
import { hasChanges, skipIfUnchanged, NO_CHANGES_MESSAGE } from './dirty';

const showSnackbar = vi.hoisted(() => vi.fn());
vi.mock('../snackbar/snackbar', () => ({ showSnackbar }));

describe('hasChanges', () => {
  it('treats null, undefined and blank strings as the same empty value', () => {
    expect(hasChanges({ a: '', b: null, c: undefined }, { a: undefined, b: '  ', c: null })).toBe(false);
  });

  it('trims strings and compares numbers with their string form', () => {
    expect(hasChanges({ name: ' Spa ', price: '10' }, { name: 'Spa', price: 10 })).toBe(false);
    expect(hasChanges({ name: 'Spa 2' }, { name: 'Spa' })).toBe(true);
  });

  it('ignores key order and empty keys in nested objects', () => {
    expect(hasChanges({ addr: { city: 'Pune', zip: '' } }, { addr: { city: 'Pune' } })).toBe(false);
    expect(hasChanges({ addr: { city: 'Pune', zip: '1' } }, { addr: { city: 'Pune' } })).toBe(true);
  });

  it('compares arrays by position, or as sets when unordered', () => {
    expect(hasChanges({ ids: ['a', 'b'] }, { ids: ['b', 'a'] })).toBe(true);
    expect(hasChanges({ ids: ['a', 'b'] }, { ids: ['b', 'a'] }, undefined, { unordered: true })).toBe(false);
    expect(hasChanges({ ids: ['a'] }, { ids: ['a', 'b'] }, undefined, { unordered: true })).toBe(true);
  });

  it('treats booleans and a changed-then-restored field as unchanged', () => {
    expect(hasChanges({ on: true }, { on: true })).toBe(false);
    expect(hasChanges({ on: false }, { on: true })).toBe(true);
    expect(hasChanges({ name: 'Spa' }, { name: 'Spa' })).toBe(false);
  });

  it('compares only the given keys', () => {
    expect(hasChanges({ a: '1', b: 'x' }, { a: '1', b: 'y' }, ['a'])).toBe(false);
    expect(hasChanges({ a: '2', b: 'x' }, { a: '1', b: 'x' }, ['a'])).toBe(true);
  });
});

describe('skipIfUnchanged', () => {
  it('shows the toast and returns true when nothing changed', () => {
    showSnackbar.mockClear();
    expect(skipIfUnchanged({ a: '1' }, { a: 1 })).toBe(true);
    expect(showSnackbar).toHaveBeenCalledWith(NO_CHANGES_MESSAGE, { variant: 'success' });
  });

  it('returns false silently when something changed', () => {
    showSnackbar.mockClear();
    expect(skipIfUnchanged({ a: '2' }, { a: 1 })).toBe(false);
    expect(showSnackbar).not.toHaveBeenCalled();
  });
});
