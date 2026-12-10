import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiRequestError } from '../../../api/rbac/client';
import content from '../../../content.json';
import ProductDetail from './product-detail';

/**
 * Feature: the product page's loading state (PLANNING §7 item 8). While the product loads the page
 * keeps its own layout (breadcrumb, gallery and buy column, details and sidebar, related rail)
 * drawn with `sky-skeleton`; it is replaced by the product, or by the not-found panel on an error.
 */
const m = vi.hoisted(() => ({ product: vi.fn(), products: vi.fn() }));
vi.mock('../../../api/catalog', () => ({
  getCatalogProduct: (slug: string) => m.product(slug),
  listCatalogProducts: () => m.products(),
  listCatalogBanners: () => Promise.resolve({ data: [] }),
}));
vi.mock('@skylabs-monorepo/shared-auth/react', () => ({ useAuth: () => ({ isAuthenticated: false, token: null }) }));
vi.mock('../../../wishlist/wishlist-context', () => ({
  useWishlist: () => ({ has: () => false, hasProduct: () => false, toggle: vi.fn(), toggleProduct: vi.fn(), isPending: () => false }),
}));

const t = content.products.detail;
const PRODUCT = {
  id: 'p1',
  slug: 'shampoo',
  name: 'Daily Hair Care Shampoo',
  brand: 'VitalityCare',
  description: '<p>A gentle shampoo.</p>',
  summary: null,
  price: '699',
  originalPrice: '899',
  discount: 22,
  image: null,
  imageAlt: null,
  mediaImages: [],
  vendor: { id: 'v1', businessName: 'Vitality', slug: 'vitality', logoUrl: null },
};

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={['/products/shampoo']}>
      <Routes>
        <Route path="/products/:slug" element={<ProductDetail />} />
      </Routes>
    </MemoryRouter>,
  );

beforeEach(() => {
  m.product.mockReset();
  m.products.mockReset().mockResolvedValue({ data: [] });
});

describe('ProductDetail loading state', () => {
  it('draws every section of the page with sky-skeleton while the product loads', () => {
    m.product.mockReturnValue(new Promise(() => undefined));
    renderPage();
    expect(screen.getAllByRole('status')[0].textContent).toBe(t.loading);
    // The page's own layout: gallery, buy column, details band with its sidebar panels, related rail.
    ['.product-detail__gallery', '.product-detail__buy', '.product-detail__title', '.product-detail__price-row', '.product-detail__qty', '.product-detail__actions', '.product-detail__content', '.product-detail__sidebar', '.product-detail__related'].forEach((selector) => {
      expect(document.querySelector(`${selector} sky-skeleton`), selector).toBeTruthy();
    });
    expect(document.querySelectorAll('.product-detail__panel')).toHaveLength(2);
    // Details: the static headings and accordion shell stay; the product's own content is a skeleton.
    expect(screen.getByRole('heading', { level: 2, name: t.detailsHeading })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 3, name: t.soldBy })).toBeTruthy();
    expect(document.querySelector('.product-detail__accordion sky-skeleton')).toBeTruthy();
    document.querySelectorAll('.product-detail__panel').forEach((panel) => expect(panel.querySelector('sky-skeleton')).toBeTruthy());
    expect(screen.queryByRole('heading', { level: 1 })).toBeNull();
  });

  it('replaces the skeleton with the product once it loads', async () => {
    m.product.mockResolvedValue({ data: PRODUCT });
    renderPage();
    expect(await screen.findByRole('heading', { level: 1, name: PRODUCT.name })).toBeTruthy();
    expect(document.querySelector('.product-detail sky-skeleton')).toBeNull();
  });

  it('drops the skeleton for the not-found panel when the product cannot load', async () => {
    m.product.mockRejectedValue(new ApiRequestError('Not found', 404));
    renderPage();
    await waitFor(() => expect(document.querySelector('.product-detail--empty sky-info-card')).toBeTruthy());
    expect(document.querySelector('.product-detail sky-skeleton')).toBeNull();
  });
});
