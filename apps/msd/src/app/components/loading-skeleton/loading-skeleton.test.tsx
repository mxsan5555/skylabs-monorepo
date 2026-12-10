import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { CardGridSkeleton, PageSkeleton } from './loading-skeleton';
import { DetailSkeleton, RouteFallback, WishlistGridSkeleton } from './page-skeletons';

const skeletons = (container: HTMLElement) => container.querySelectorAll('sky-skeleton');

describe('loading skeleton presets', () => {
  it('announces one busy status region with the page-supplied label', () => {
    const { container } = render(<CardGridSkeleton label="Loading deals…" card="deal" count={3} />);
    const status = screen.getByRole('status');
    expect(status.getAttribute('aria-busy')).toBe('true');
    expect(status.textContent).toBe('Loading deals…');
    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(container.querySelectorAll('.skeleton-card')).toHaveLength(3);
    // The blocks are decorative: only the region carries the label.
    skeletons(container).forEach((el) => expect(el.getAttribute('label')).toBeNull());
  });

  it('lays the card skeletons out like CardGrid, per layout', () => {
    const { container, rerender } = render(<CardGridSkeleton label="x" card="deal" />);
    expect(container.querySelector('.card-grid__list')).toBeTruthy();
    expect(container.querySelector('.card-grid__list--list')).toBeNull();
    rerender(<CardGridSkeleton label="x" card="deal" layout="list" />);
    expect(container.querySelector('.card-grid__list--list')).toBeTruthy();
  });

  it('gives each card kind its own structure', () => {
    const { container, rerender } = render(<CardGridSkeleton label="x" card="deal" count={1} />);
    // Deal: image, price row, title, divided place rows, action.
    expect(container.querySelector('.skeleton-card__media')).toBeTruthy();
    expect(container.querySelector('.skeleton-card__body--divided')).toBeTruthy();
    expect(container.querySelector('.skeleton-card__place')).toBeTruthy();
    expect(container.querySelector('.skeleton-card__actions')).toBeTruthy();
    rerender(<CardGridSkeleton label="x" card="product" count={1} />);
    // Product: description lines and business name in a group, no place divider.
    expect(container.querySelector('.skeleton-card__group')).toBeTruthy();
    expect(container.querySelector('.skeleton-card__place')).toBeNull();
    rerender(<CardGridSkeleton label="x" card="therapist" count={1} />);
    expect(container.querySelector('.skeleton-card__body--compact')).toBeTruthy();
    expect(container.querySelector('.skeleton-card__actions')).toBeNull();
    rerender(<CardGridSkeleton label="x" card="category" count={1} />);
    expect(container.querySelector('.skeleton-category__media')).toBeTruthy();
    rerender(<CardGridSkeleton label="x" card="post" count={1} />);
    expect(container.querySelector('.skeleton-card--post')).toBeTruthy();
    rerender(<CardGridSkeleton label="x" card="order" count={1} layout="list" />);
    // Order: the real receipt classes, with two purchase lines.
    expect(container.querySelector('.summary-panel')).toBeTruthy();
    expect(container.querySelectorAll('.purchase-line')).toHaveLength(2);
    rerender(<CardGridSkeleton label="x" card="deal" count={2} layout="compact" />);
    expect(container.querySelectorAll('.skeleton-card__body--tile')).toHaveLength(2);
  });

  it('renders the detail and page presets with a label', () => {
    const detail = render(<DetailSkeleton label="Loading deal…" />);
    expect(screen.getAllByRole('status')[0].textContent).toBe('Loading deal…');
    expect(skeletons(detail.container).length).toBeGreaterThan(1);
    detail.unmount();
    const page = render(<PageSkeleton label="Loading page…" />);
    expect(screen.getByRole('status').textContent).toBe('Loading page…');
    expect(skeletons(page.container).length).toBeGreaterThan(1);
  });

  it('draws exactly one wishlist skeleton per remembered saved item, of the same kind', () => {
    localStorage.setItem('msd.wishlistShape', 'dpd');
    const { container, unmount } = render(<WishlistGridSkeleton label="x" />);
    const cards = Array.from(container.querySelectorAll('.wishlist-grid__item'));
    expect(cards).toHaveLength(3);
    expect(cards.map((c) => !!c.querySelector('.skeleton-card__group'))).toEqual([false, true, false]);
    unmount();
    localStorage.removeItem('msd.wishlistShape');
    expect(render(<WishlistGridSkeleton label="x" />).container.querySelectorAll('.wishlist-grid__item')).toHaveLength(0);
  });

  it.each([
    ['/wishlist', '.wishlist-grid'],
    ['/my-account/wishlist', '.wishlist-page--account'],
    ['/orders', '.summary-panel'],
    ['/orders/ord-1', '.split-layout .purchase-line'],
    ['/orders/ord-1/confirmation', '.split-layout .purchase-line'],
    ['/my-account/payments', '.entity-list'],
    ['/my-account/invoices', '.entity-list'],
    ['/blog/spa-tips', '.post__cover'],
    ['/my-account/profile', '.form-panel'],
    ['/showcase', '.showcase-shell'],
    ['/cart', '.purchase-lines'],
    ['/vendor/spa', '.vendor-page__hero'],
    ['/deal/hot-stone', '.detail-page__aside'],
    ['/therapist/arjun', '.detail-page__aside'],
    ['/products/shampoo', '.product-detail__details'],
    ['/explore', '.card-grid__list'],
    ['/privacy', '.loading-skeleton--page'],
  ])('draws the page %s will become while its chunk loads', (path, selector) => {
    const { container } = render(
      <MemoryRouter initialEntries={[path]}>
        <RouteFallback />
      </MemoryRouter>,
    );
    expect(container.querySelector(selector)).toBeTruthy();
    expect(screen.getAllByRole('status').length).toBeGreaterThan(0);
  });
});
