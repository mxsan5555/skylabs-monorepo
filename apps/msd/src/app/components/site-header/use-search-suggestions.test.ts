import { renderHook } from '@testing-library/react';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CatalogCategoryWithChildren, CatalogDeal, CatalogProduct, CatalogTherapist } from '../../../api/catalog';
import { useSearchSuggestions } from './use-search-suggestions';

const listCatalogDealsMock = vi.fn();
const listCatalogProductsMock = vi.fn();
const listCatalogTherapistsMock = vi.fn();

vi.mock('../../../api/catalog', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../api/catalog')>()),
  listCatalogDeals: (...args: unknown[]) => listCatalogDealsMock(...args),
  listCatalogProducts: (...args: unknown[]) => listCatalogProductsMock(...args),
  listCatalogTherapists: (...args: unknown[]) => listCatalogTherapistsMock(...args),
}));


const CATEGORIES: CatalogCategoryWithChildren[] = [
  {
    id: 'cat-1',
    name: 'Massage',
    slug: 'massage',
    description: null,
    children: [{ id: 'sub-1', name: 'Swedish', slug: 'swedish', description: null }],
  },
];

function deal(overrides: Partial<CatalogDeal>): CatalogDeal {
  return {
    id: 'deal-1',
    title: 'Full Body Massage',
    slug: 'full-body-massage',
    shortDescription: null,
    description: null,
    termsAndConditions: null,
    notes: null,
    policy: null,
    originalPrice: '999',
    salePrice: '699',
    discountPercent: 30,
    durationMinutes: 60,
    images: [],
    category: null,
    subcategory: null,
    vendor: null,
    branch: null,
    packages: [],
    ...overrides,
  } as CatalogDeal;
}

function product(overrides: Partial<CatalogProduct>): CatalogProduct {
  return {
    id: 'product-1',
    name: 'Massage Oil',
    slug: 'massage-oil',
    brand: null,
    description: null,
    summary: null,
    image: null,
    imageAlt: null,
    price: '299',
    originalPrice: null,
    discount: null,
    category: null,
    subcategory: null,
    vendor: null,
    ...overrides,
  } as CatalogProduct;
}

function therapist(overrides: Partial<CatalogTherapist>): CatalogTherapist {
  return {
    id: 'therapist-1',
    therapistType: 'Massage Therapist',
    personName: 'Asha Kumar',
    gender: null,
    specialization: null,
    bio: null,
    experienceYears: null,
    photoUrl: null,
    packages: [],
    vendor: null,
    branch: null,
    ...overrides,
  } as CatalogTherapist;
}

const NO_LOCATION = { city: null, searchCity: null, state: null, coords: null };

beforeEach(() => {
  vi.useFakeTimers();
  listCatalogDealsMock.mockReset().mockResolvedValue({ data: [] });
  listCatalogProductsMock.mockReset().mockResolvedValue({ data: [] });
  listCatalogTherapistsMock.mockReset().mockResolvedValue({ data: [] });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useSearchSuggestions', () => {
  it('lists the top categories below the minimum query length, without calling any API', () => {
    const { result } = renderHook(() => useSearchSuggestions('m', CATEGORIES, NO_LOCATION));
    expect(result.current.groups.map((g) => g.key)).toEqual(['browse']);
    expect(result.current.groups[0].items).toEqual([{ id: 'cat-1', label: 'Massage', href: '/category/massage', categorySlug: 'massage' }]);
    expect(result.current.loading).toBe(false);
    expect(listCatalogDealsMock).not.toHaveBeenCalled();
  });

  it('matches categories and subcategories synchronously, before the debounced API calls resolve', () => {
    const { result } = renderHook(() => useSearchSuggestions('swed', CATEGORIES, NO_LOCATION));
    const matched = result.current.groups.find((g) => g.key === 'categories');
    expect(matched?.items).toEqual([{ id: 'sub-1', label: 'Swedish', sublabel: 'Massage', href: '/category/massage?sub=swedish', categorySlug: 'massage' }]);
    expect(result.current.loading).toBe(true);
  });

  it('debounces the deal/product/therapist fetch and binds deals/therapists to the default 20 km radius (D40, ST-57)', async () => {
    listCatalogDealsMock.mockResolvedValue({ data: [deal({ id: 'd1', title: 'Hot Stone Massage' })] });
    const location = { city: 'Pune', searchCity: null, state: 'Maharashtra', coords: { latitude: 18.5, longitude: 73.8 } };
    const { result } = renderHook(() => useSearchSuggestions('massage', CATEGORIES, location));

    expect(listCatalogDealsMock).not.toHaveBeenCalled();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(250);
    });

    expect(result.current.loading).toBe(false);
    expect(listCatalogDealsMock).toHaveBeenCalledWith(
      expect.objectContaining({ search: 'massage', latitude: 18.5, longitude: 73.8, radiusKm: 20 }),
    );
    expect(listCatalogDealsMock.mock.calls[0][0]).not.toHaveProperty('city');
    expect(listCatalogTherapistsMock).toHaveBeenCalledWith(
      expect.objectContaining({ search: 'massage', latitude: 18.5, longitude: 73.8, radiusKm: 20 }),
    );
    const dealsGroup = result.current.groups.find((g) => g.key === 'deals');
    expect(dealsGroup?.rich).toBe(true);
    expect(dealsGroup?.items[0]).toMatchObject({
      id: 'd1',
      label: 'Hot Stone Massage',
      href: '/deal/full-body-massage', // PLANNING §2.7 slug URLs
      price: '₹699',
      originalPrice: '₹999',
      discount: '-30%',
    });
  });

  it('collapses rapid keystrokes into a single fetch for the latest query only', async () => {
    const { rerender } = renderHook(({ q }) => useSearchSuggestions(q, CATEGORIES, NO_LOCATION), {
      initialProps: { q: 'ma' },
    });
    rerender({ q: 'mas' });
    rerender({ q: 'massa' });
    rerender({ q: 'massage' });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(250);
    });
    expect(listCatalogDealsMock).toHaveBeenCalledTimes(1);
    expect(listCatalogDealsMock).toHaveBeenCalledWith(expect.objectContaining({ search: 'massage' }));
  });

  it('discards a stale response that resolves after a newer query has already superseded it', async () => {
    let resolveFirst!: (v: { data: CatalogDeal[] }) => void;
    listCatalogDealsMock.mockImplementationOnce(() => new Promise((resolve) => (resolveFirst = resolve)));

    const { result, rerender } = renderHook(({ q }) => useSearchSuggestions(q, CATEGORIES, NO_LOCATION), {
      initialProps: { q: 'stale query' },
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(250);
    });

    listCatalogDealsMock.mockResolvedValue({ data: [deal({ id: 'fresh', title: 'Fresh Deal' })] });
    rerender({ q: 'fresh query' });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(250);
    });
    expect(result.current.loading).toBe(false);

    await act(async () => {
      resolveFirst({ data: [deal({ id: 'stale', title: 'Stale Deal' })] });
      await Promise.resolve();
      await Promise.resolve();
    });

    const dealsGroup = result.current.groups.find((g) => g.key === 'deals');
    expect(dealsGroup?.items.map((i) => i.id)).toEqual(['fresh']);
  });

  it('maps products and therapists to their detail-page hrefs', async () => {
    listCatalogProductsMock.mockResolvedValue({ data: [product({ id: 'p1', name: 'Massage Oil', brand: 'AromaCo' })] });
    listCatalogTherapistsMock.mockResolvedValue({ data: [therapist({ id: 't1', personName: 'Asha Kumar', therapistType: 'Legs Therapist' })] });
    const { result } = renderHook(() => useSearchSuggestions('massage', CATEGORIES, NO_LOCATION));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(250);
    });

    expect(result.current.groups.find((g) => g.key === 'products')?.items[0]).toMatchObject({
      id: 'p1',
      label: 'Massage Oil',
      sublabel: 'AromaCo',
      href: '/products/massage-oil',
      price: '₹299',
    });
    expect(result.current.groups.find((g) => g.key === 'therapists')?.items[0]).toMatchObject({
      id: 't1',
      label: 'Asha Kumar',
      sublabel: 'Legs Therapist',
      href: '/therapist/t1',
    });
  });

  it('formats therapist distance and lowest package price, and sums the API totals', async () => {
    listCatalogDealsMock.mockResolvedValue({ data: [], meta: { total: 12 } });
    listCatalogTherapistsMock.mockResolvedValue({
      data: [
        therapist({
          id: 't1',
          distanceKm: 3.46,
          packages: [{ sellingPrice: '900' }, { sellingPrice: '600' }] as unknown as CatalogTherapist['packages'],
        }),
      ],
      meta: { total: 3 },
    });
    const { result } = renderHook(() => useSearchSuggestions('massage', CATEGORIES, NO_LOCATION));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(250);
    });
    expect(result.current.groups.find((g) => g.key === 'therapists')?.items[0]).toMatchObject({
      distance: '3.5 km',
      price: 'From ₹600',
    });
    expect(result.current.total).toBe(15);
  });

  it('re-runs the search when the location changes', async () => {
    const { rerender } = renderHook(({ loc }) => useSearchSuggestions('massage', CATEGORIES, loc), {
      initialProps: { loc: NO_LOCATION },
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(250);
    });
    rerender({ loc: { city: null, searchCity: 'Gorakhpur', state: 'Uttar Pradesh', coords: null } });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(250);
    });
    expect(listCatalogDealsMock).toHaveBeenCalledWith(
      expect.objectContaining({ city: 'Gorakhpur', state: 'Uttar Pradesh' }),
    );
  });

  it('with an explicit city override (item F4), falls back to deals outside it, nearest first, with a note and no total', async () => {
    listCatalogDealsMock
      .mockResolvedValueOnce({ data: [], meta: { total: 0 } })
      .mockResolvedValueOnce({ data: [deal({ id: 'far', title: 'Classic Body Massage' })], meta: { total: 6 } });
    const location = { city: 'Gorakhpur', searchCity: 'Gorakhpur', state: 'Uttar Pradesh', coords: { latitude: 26.7, longitude: 83.3 } };
    const { result } = renderHook(() => useSearchSuggestions('massage', CATEGORIES, location));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(250);
    });
    expect(listCatalogDealsMock).toHaveBeenCalledTimes(2);
    expect(listCatalogDealsMock.mock.calls[0][0]).toMatchObject({ city: 'Gorakhpur', state: 'Uttar Pradesh' });
    const wider = listCatalogDealsMock.mock.calls[1][0];
    expect(wider).toMatchObject({ search: 'massage', latitude: 26.7, longitude: 83.3 });
    expect(wider.city).toBeUndefined();
    expect(wider.state).toBeUndefined();
    expect(wider.radiusKm).toBeUndefined();
    const dealsGroup = result.current.groups.find((g) => g.key === 'deals');
    expect(dealsGroup?.items.map((i) => i.id)).toEqual(['far']);
    expect(dealsGroup?.note).toBe('No deals in Gorakhpur yet. These are from other states.');
    expect(result.current.total).toBeNull();
  });

  it('keeps the deals group note-free when an explicit city override already has deals', async () => {
    listCatalogDealsMock.mockResolvedValue({ data: [deal({ id: 'local' })] });
    const location = { city: 'Pune', searchCity: 'Pune', state: 'Maharashtra', coords: null };
    const { result } = renderHook(() => useSearchSuggestions('massage', CATEGORIES, location));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(250);
    });
    expect(listCatalogDealsMock).toHaveBeenCalledTimes(1);
    expect(result.current.groups.find((g) => g.key === 'deals')?.note).toBeUndefined();
  });

  it('with no explicit city override, shows the inline "No deals within {km} km" note (D40, ST-57), same copy as ListingBody', async () => {
    listCatalogDealsMock.mockResolvedValue({ data: [], meta: { total: 0 } });
    // Therapists still matched the query — without this, the hook treats it as "nothing matched
    // at all" and drops the note in favour of the generic no-results message (see the no-radius
    // test below for that case).
    listCatalogTherapistsMock.mockResolvedValue({ data: [therapist({ id: 't1' })] });
    const location = { city: 'Gorakhpur', searchCity: null, state: 'Uttar Pradesh', coords: { latitude: 26.7, longitude: 83.3 } };
    const { result } = renderHook(() => useSearchSuggestions('massage', CATEGORIES, location));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(250);
    });
    expect(listCatalogDealsMock).toHaveBeenCalledTimes(1); // one bounded fetch, never a widening second call
    expect(listCatalogDealsMock).toHaveBeenCalledWith(expect.objectContaining({ radiusKm: 20 }));
    const dealsGroup = result.current.groups.find((g) => g.key === 'deals');
    expect(dealsGroup?.note).toBe('No deals within 20 km of Gorakhpur');
    expect(result.current.total).toBeNull();
  });

  it('with no explicit city override and no coordinates, sends no radius and shows no note', async () => {
    listCatalogDealsMock.mockResolvedValue({ data: [] });
    const location = { city: null, searchCity: null, state: null, coords: null };
    const { result } = renderHook(() => useSearchSuggestions('massage', CATEGORIES, location));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(250);
    });
    expect(listCatalogDealsMock.mock.calls[0][0].radiusKm).toBeUndefined();
    expect(result.current.groups.find((g) => g.key === 'deals')?.note).toBeUndefined();
  });

  it('suppresses the "No deals within" note when the query matches nothing anywhere, not just no deals nearby', async () => {
    listCatalogDealsMock.mockResolvedValue({ data: [] });
    const location = { city: 'Gorakhpur', searchCity: null, state: 'Uttar Pradesh', coords: { latitude: 26.7, longitude: 83.3 } };
    const { result } = renderHook(() => useSearchSuggestions('zzz-no-match', CATEGORIES, location));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(250);
    });
    expect(result.current.groups).toEqual([]);
  });

  it('reports no groups once every source settles empty', async () => {
    const { result } = renderHook(() => useSearchSuggestions('nothingmatches', CATEGORIES, NO_LOCATION));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(250);
    });
    expect(result.current.loading).toBe(false);
    expect(result.current.groups).toEqual([]);
  });

  it('keeps deal/product suggestions when one endpoint rejects', async () => {
    listCatalogDealsMock.mockResolvedValue({ data: [deal({ id: 'd1', title: 'Hot Stone Massage' })] });
    listCatalogTherapistsMock.mockRejectedValue(new Error('boom'));
    const { result } = renderHook(() => useSearchSuggestions('massage', CATEGORIES, NO_LOCATION));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(250);
    });
    expect(result.current.loading).toBe(false);
    expect(result.current.groups.find((g) => g.key === 'deals')?.items).toHaveLength(1);
    expect(result.current.groups.find((g) => g.key === 'therapists')).toBeUndefined();
  });
});
