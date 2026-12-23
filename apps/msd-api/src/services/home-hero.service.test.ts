import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../lib/prisma', async () => {
  const { createPrismaMock } = await import('../test-utils/prisma-mock');
  return { prisma: createPrismaMock() };
});

import { prisma } from '../lib/prisma';
import {
  getPublicHomeHero,
  countEligibleSlides,
  createSlide,
  ineligibleReason,
  listSliderOverview,
  reorderSlides,
  MIN_ELIGIBLE_SLIDES,
} from './home-hero.service';

const prismaMock = vi.mocked(prisma, true);

/** A minimal PUBLIC_DEAL_SELECT-shaped deal row — only the fields this service's own logic
 *  touches (id) actually matter for these tests; the rest is opaque pass-through. */
function dealRow(id: string) {
  return { id, title: `Deal ${id}` };
}

function slideRows(n: number, prefix = 's') {
  return Array.from({ length: n }, (_, i) => ({ id: `${prefix}${i}`, sortOrder: i, deal: dealRow(`d${prefix}${i}`) }));
}

beforeEach(() => {
  vi.clearAllMocks();
});

/**
 * Feature: Home Hero — public read publish gate
 * Scenario: `MIN_ELIGIBLE_SLIDES` (5) is the hard floor for a slider — including the
 * Global/Default one — to ever be served publicly. Below that, the state falls back to
 * Global/Default; if even Global/Default isn't publishable, the response is an empty list
 * (never a partial/incomplete slider).
 */
describe('getPublicHomeHero — publish gate + fallback', () => {
  it('serves the requested state directly once it has >= MIN_ELIGIBLE_SLIDES eligible slides', async () => {
    expect(MIN_ELIGIBLE_SLIDES).toBe(5);
    prismaMock.homeHeroSlide.findMany.mockResolvedValueOnce(slideRows(5, 'up'));
    const result = await getPublicHomeHero('Uttar Pradesh');
    expect(result.state).toBe('Uttar Pradesh');
    expect(result.slides).toHaveLength(5);
    // Only one query needed — never falls through to Global/Default once the state itself qualifies.
    expect(prismaMock.homeHeroSlide.findMany).toHaveBeenCalledTimes(1);
  });

  it('falls back to the Global/Default slider when the requested state has fewer than 5 eligible slides', async () => {
    prismaMock.homeHeroSlide.findMany
      .mockResolvedValueOnce(slideRows(3, 'up')) // the requested state: only 3, not enough
      .mockResolvedValueOnce(slideRows(6, 'g')); // Global/Default: 6, enough
    const result = await getPublicHomeHero('Uttar Pradesh');
    expect(result.state).toBeNull();
    expect(result.slides).toHaveLength(6);
    expect(prismaMock.homeHeroSlide.findMany).toHaveBeenCalledTimes(2);
    // Second call must query state: null (Global/Default), not the originally-requested state.
    expect(prismaMock.homeHeroSlide.findMany.mock.calls[1][0].where.state).toBeNull();
  });

  it('returns an empty slide list when even the Global/Default slider is under the minimum', async () => {
    prismaMock.homeHeroSlide.findMany
      .mockResolvedValueOnce(slideRows(2, 'up'))
      .mockResolvedValueOnce(slideRows(4, 'g'));
    const result = await getPublicHomeHero('Uttar Pradesh');
    expect(result.state).toBeNull();
    expect(result.slides).toEqual([]);
  });

  it('with no state requested, checks only the Global/Default slider directly (no wasted query)', async () => {
    prismaMock.homeHeroSlide.findMany.mockResolvedValueOnce(slideRows(5, 'g'));
    const result = await getPublicHomeHero();
    expect(result.state).toBeNull();
    expect(result.slides).toHaveLength(5);
    expect(prismaMock.homeHeroSlide.findMany).toHaveBeenCalledTimes(1);
  });

  it('every query includes the eligibility filter (an active deal or an active product) — never trusts a caller override', async () => {
    prismaMock.homeHeroSlide.findMany.mockResolvedValueOnce(slideRows(5, 'up'));
    await getPublicHomeHero('Uttar Pradesh');
    const call = prismaMock.homeHeroSlide.findMany.mock.calls[0][0];
    expect(call.where.isActive).toBe(true);
    const [dealBranch, productBranch] = call.where.OR;
    expect(dealBranch.deal.is.status).toBe('ACTIVE');
    expect(dealBranch.deal.is).not.toHaveProperty('approvalStatus'); // no approval step (D6)
    expect(productBranch.product.is.isActive).toBe(true);
  });

  it('returns deal and product slides with their type', async () => {
    prismaMock.homeHeroSlide.findMany.mockResolvedValueOnce([
      ...slideRows(4, 'd').map((s) => ({ ...s, product: null })),
      { id: 'p0', sortOrder: 9, deal: null, product: { id: 'prod-1', name: 'Massage Oil' } },
    ]);
    const result = await getPublicHomeHero('Uttar Pradesh');
    expect(result.slides.map((s) => s.type)).toEqual(['deal', 'deal', 'deal', 'deal', 'product']);
    expect(result.slides[4]).toEqual({ id: 'p0', type: 'product', product: { id: 'prod-1', name: 'Massage Oil' } });
  });
});

/**
 * Feature: Home Hero — location filter
 * Scenario: a visitor with a known point only ever sees deals whose branch is within the radius;
 * other cities' slides (state or Global/Default) are dropped, never used as a fallback.
 */
describe('getPublicHomeHero — near the visitor', () => {
  const noida = { latitude: 28.58, longitude: 77.315, radiusKm: 20 };
  const deal = (id: string, latitude: number | null, longitude: number | null) => ({ id, branch: { latitude, longitude } });
  const slide = (id: string, d: ReturnType<typeof deal>) => ({ id: `s-${id}`, sortOrder: 0, deal: d, product: null });

  it('keeps nearby deals and drops other cities and branches without coordinates', async () => {
    prismaMock.homeHeroSlide.findMany
      .mockResolvedValueOnce([slide('mumbai', deal('mumbai', 19.076, 72.8777)), slide('noida', deal('noida', 28.57, 77.32))])
      .mockResolvedValueOnce([slide('nocoords', deal('nocoords', null, null))]);
    const result = await getPublicHomeHero('Uttar Pradesh', noida);
    expect(result.slides.map((s) => s.id)).toEqual(['s-noida']);
  });

  it('merges the state slider and Global/Default without duplicating an item, and ignores the 5-slide gate', async () => {
    prismaMock.homeHeroSlide.findMany
      .mockResolvedValueOnce([slide('a', deal('a', 28.58, 77.31))])
      .mockResolvedValueOnce([slide('a', deal('a', 28.58, 77.31)), slide('b', deal('b', 28.6, 77.3))]);
    const result = await getPublicHomeHero('Uttar Pradesh', noida);
    expect(result.slides).toHaveLength(2);
  });

  it('returns no slides — not another city\'s — when nothing is within the radius', async () => {
    prismaMock.homeHeroSlide.findMany.mockResolvedValue([slide('mumbai', deal('mumbai', 19.076, 72.8777))]);
    const result = await getPublicHomeHero('Uttar Pradesh', noida);
    expect(result.slides).toEqual([]);
  });

  it('drops product slides (products carry no location of their own)', async () => {
    prismaMock.homeHeroSlide.findMany.mockResolvedValue([{ id: 'p0', sortOrder: 0, deal: null, product: { id: 'prod-1' } }]);
    const result = await getPublicHomeHero(undefined, noida);
    expect(result.slides).toEqual([]);
  });
});

describe('countEligibleSlides', () => {
  it('counts only isActive slides whose deal currently satisfies VISIBLE_DEAL_WHERE', async () => {
    prismaMock.homeHeroSlide.findMany.mockResolvedValue(slideRows(3, 'x'));
    const count = await countEligibleSlides('Delhi');
    expect(count).toBe(3);
    const call = prismaMock.homeHeroSlide.findMany.mock.calls[0][0];
    expect(call.where.state).toBe('Delhi');
    expect(call.where.isActive).toBe(true);
  });

  it('counts the Global/Default slider when state is null', async () => {
    prismaMock.homeHeroSlide.findMany.mockResolvedValue(slideRows(1, 'y'));
    await countEligibleSlides(null);
    const call = prismaMock.homeHeroSlide.findMany.mock.calls[0][0];
    expect(call.where.state).toBeNull();
  });
});

describe('createSlide (PLANNING §7)', () => {
  const PRODUCT_ID = 'a1a1a1a1-0000-4000-8000-000000000001';

  it('adds a product slide when the product belongs to the state', async () => {
    prismaMock.product.findFirst.mockResolvedValue({ id: PRODUCT_ID } as never);
    prismaMock.homeHeroSlide.findFirst.mockResolvedValue(null);
    prismaMock.homeHeroSlide.create.mockResolvedValue({ id: 's1', productId: PRODUCT_ID, deal: null, product: { isActive: true, vendor: { status: 'ACTIVE' } } } as never);
    await createSlide({ itemType: 'product', itemId: PRODUCT_ID, state: 'Uttar Pradesh', sortOrder: 0 });
    expect(prismaMock.product.findFirst.mock.calls[0][0]!.where).toMatchObject({
      id: PRODUCT_ID,
      vendor: { is: { branches: { some: { state: 'Uttar Pradesh', isActive: true } } } },
    });
    expect(prismaMock.homeHeroSlide.create.mock.calls[0][0].data).toMatchObject({ productId: PRODUCT_ID, dealId: null, state: 'Uttar Pradesh' });
  });

  it('refuses an item from another state with 422', async () => {
    prismaMock.deal.findFirst.mockResolvedValue(null);
    await expect(createSlide({ itemType: 'deal', itemId: PRODUCT_ID, state: 'Delhi', sortOrder: 0 })).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    expect(prismaMock.homeHeroSlide.create).not.toHaveBeenCalled();
  });

  it('refuses the same item twice in one slider with 409', async () => {
    prismaMock.deal.findFirst.mockResolvedValue({ id: PRODUCT_ID } as never);
    prismaMock.homeHeroSlide.findFirst.mockResolvedValue({ id: 'existing' } as never);
    await expect(createSlide({ itemType: 'deal', itemId: PRODUCT_ID, state: null, sortOrder: 0 })).rejects.toMatchObject({ code: 'CONFLICT' });
    expect(prismaMock.homeHeroSlide.findFirst.mock.calls[0][0]!.where).toEqual({ state: null, dealId: PRODUCT_ID });
  });
});

describe('listSliderOverview (D28)', () => {
  const at = new Date('2026-10-18T10:00:00Z');
  const deal = (ok: boolean) => ({
    status: ok ? 'ACTIVE' : 'INACTIVE',
    approvalStatus: 'APPROVED',
    vendor: { status: 'ACTIVE' },
    branch: { isActive: true },
  });
  const product = { isActive: true, vendor: { status: 'ACTIVE' } };

  it('lists Global first, then each state, with status, progress and counts', async () => {
    prismaMock.homeHeroSlide.findMany.mockResolvedValue([
      ...Array.from({ length: 5 }, (_, i) => ({ state: null, isActive: true, updatedAt: at, deal: deal(true), product: null, id: `g${i}` })),
      { state: 'Delhi', isActive: true, updatedAt: at, deal: deal(true), product: null, id: 'd1' },
      { state: 'Delhi', isActive: true, updatedAt: at, deal: null, product, id: 'd2' },
      { state: 'Delhi', isActive: true, updatedAt: at, deal: deal(false), product: null, id: 'd3' },
    ] as never);
    const rows = await listSliderOverview();
    expect(rows).toEqual([
      { state: null, status: 'LIVE', eligibleCount: 5, minimumRequired: 5, deals: 5, products: 0, updatedAt: at },
      { state: 'Delhi', status: 'DRAFT', eligibleCount: 2, minimumRequired: 5, deals: 2, products: 1, updatedAt: at },
    ]);
  });

  it('always lists Global, even with no slides', async () => {
    prismaMock.homeHeroSlide.findMany.mockResolvedValue([]);
    expect(await listSliderOverview()).toEqual([
      { state: null, status: 'EMPTY', eligibleCount: 0, minimumRequired: 5, deals: 0, products: 0, updatedAt: null },
    ]);
  });
});

describe('reorderSlides', () => {
  const ID = (n: number) => `a1a1a1a1-0000-4000-8000-00000000000${n}`;

  it('saves the new order in one transaction', async () => {
    prismaMock.homeHeroSlide.findMany.mockResolvedValue([{ id: ID(1) }, { id: ID(2) }, { id: ID(3) }] as never);
    prismaMock.homeHeroSlide.update.mockImplementation(((args: unknown) => args) as never);
    prismaMock.$transaction.mockResolvedValue([] as never);
    await reorderSlides('Delhi', [ID(3), ID(1), ID(2)]);
    expect(prismaMock.homeHeroSlide.findMany.mock.calls[0][0]!.where).toEqual({ state: 'Delhi' });
    expect(prismaMock.homeHeroSlide.update.mock.calls.map((c) => c[0])).toEqual([
      { where: { id: ID(3) }, data: { sortOrder: 0 } },
      { where: { id: ID(1) }, data: { sortOrder: 1 } },
      { where: { id: ID(2) }, data: { sortOrder: 2 } },
    ]);
  });

  it('refuses an order that is not exactly this slider’s slides', async () => {
    prismaMock.homeHeroSlide.findMany.mockResolvedValue([{ id: ID(1) }, { id: ID(2) }] as never);
    await expect(reorderSlides(null, [ID(1)])).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
    await expect(reorderSlides(null, [ID(1), ID(9)])).rejects.toMatchObject({ code: 'VALIDATION_ERROR' });
  });
});

describe('admin slide rows', () => {
  it('say why an item is hidden from customers', () => {
    expect(ineligibleReason({ deal: { status: 'ACTIVE', vendor: { status: 'ACTIVE' }, branch: { isActive: false } }, product: null })).toBe('Branch paused');
    expect(ineligibleReason({ deal: { status: 'DRAFT', vendor: { status: 'ACTIVE' }, branch: { isActive: true } }, product: null })).toBe('Deal is draft');
    expect(ineligibleReason({ deal: null, product: { isActive: true, vendor: { status: 'SUSPENDED' } } })).toBe('Vendor is suspended');
    expect(ineligibleReason({ deal: null, product: { isActive: false, vendor: { status: 'ACTIVE' } } })).toBe('Product is paused');
    expect(ineligibleReason({ deal: null, product: { isActive: true, vendor: { status: 'ACTIVE' } } })).toBeNull();
  });
});
