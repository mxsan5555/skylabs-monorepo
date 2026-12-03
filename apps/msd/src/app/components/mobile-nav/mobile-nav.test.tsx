import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, it, expect, vi } from 'vitest';
import '@skylabs-monorepo/shared-ui';
import content from '../../../content.json';
import { MobileHeaderActions } from '../site-header/header-actions';
import { MobileNav } from './mobile-nav';

const state = vi.hoisted(() => ({
  signedIn: false,
  customer: false,
  itemCount: 0,
  cartCount: 0,
  categories: [] as Array<{
    id: string;
    name: string;
    slug: string;
    description: null;
    children: Array<{ id: string; name: string; slug: string; description: null }>;
  }>,
}));

vi.mock('@skylabs-monorepo/shared-auth/react', () => ({
  useAuth: () => ({
    isAuthenticated: state.signedIn,
    token: state.signedIn ? 't' : null,
    bootstrap: state.signedIn ? { roles: [{ key: state.customer ? 'customer' : 'admin' }] } : null,
    signOut: vi.fn(),
  }),
}));
vi.mock('../../../wishlist/wishlist-context', () => ({
  useWishlist: () => ({ ids: new Set(), productIds: new Set(), itemCount: state.itemCount }),
}));
vi.mock('../../../hooks/use-cart-count', () => ({ useCartCount: () => state.cartCount }));
vi.mock('../../../catalog/catalog-shell', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../catalog/catalog-shell')>()),
  useCatalogShell: () => ({ status: 'ready', locations: [], categories: state.categories }),
  useCategoryLinks: () => [],
}));

const t = content.header.mobileNav;

function CurrentPath() {
  const { pathname, search } = useLocation();
  return <output data-testid="path">{pathname + search}</output>;
}

function renderNav(ui = <MobileNav />) {
  return render(
    <MemoryRouter initialEntries={['/']}>
      {ui}
      <Routes>
        <Route path="*" element={<CurrentPath />} />
      </Routes>
    </MemoryRouter>,
  );
}

const byLabel = (label: string) => document.querySelector(`[aria-label="${label}"]`) as HTMLElement;
const open = () => fireEvent.click(byLabel(t.open));
const drawer = () => screen.getByRole('dialog', { name: t.label });

beforeEach(() => {
  state.signedIn = false;
  state.customer = false;
  state.itemCount = 0;
  state.cartCount = 0;
  state.categories = [
    {
      id: 'c1',
      name: 'Massage',
      slug: 'massage',
      description: null,
      children: [
        { id: 's1', name: 'Thai Massage', slug: 'thai', description: null },
        { id: 's2', name: 'Swedish', slug: 'swedish', description: null },
      ],
    },
  ];
  document.body.style.overflow = '';
});

describe('MobileNav drawer', () => {
  it('is closed until the menu button is pressed, then shows the sections in order', () => {
    renderNav();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(byLabel(t.open).getAttribute('aria-expanded')).toBe('false');

    open();
    const panel = drawer();
    expect(within(panel).getByAltText(content.site.fullName)).toBeTruthy();
    const headings = within(panel).getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(headings).toEqual([t.categories, t.more]);
    const text = panel.textContent ?? '';
    expect(text.indexOf(t.categories)).toBeLessThan(text.indexOf(t.support));
    expect(text.indexOf(t.support)).toBeLessThan(text.indexOf(t.more));
  });

  it("shows each category as a row linking to its page, with its service count beneath and no accordion", () => {
    renderNav();
    open();
    const panel = drawer();
    expect(panel.querySelector("sky-accordion, sky-accordion-item")).toBeNull();
    const row = within(panel).getByRole("link", { name: /Massage/ });
    expect(row.getAttribute("href")).toBe("/category/massage");
    expect(row.querySelector(".mobile-nav__category-name")?.textContent).toBe("Massage");
    expect(row.querySelector(".mobile-nav__category-services")?.textContent).toBe('2 Services');
    expect(row.querySelector('.mobile-nav__category-icon')?.textContent).toBe('massage');
    expect(row.textContent).toContain(content.header.mobileNav.categoryChevron);
  });

  it('counts one subcategory as 1 Service and omits the line for none', () => {
    state.categories = [
      { id: 'c1', name: 'Hair', slug: 'hair', description: null, children: [{ id: 's1', name: 'Cut', slug: 'cut', description: null }] },
      { id: 'c2', name: 'Skin', slug: 'skin', description: null, children: [] },
    ];
    renderNav();
    open();
    const services = Array.from(drawer().querySelectorAll('.mobile-nav__category-services')).map((el) => el.textContent);
    expect(services).toEqual(['1 Service']);
  });

  it('links the six static pages from content', () => {
    renderNav();
    open();
    const panel = drawer();
    for (const page of t.pages) {
      expect(within(panel).getByRole('link', { name: page.label }).getAttribute('href')).toBe(page.to);
    }
    expect(t.pages.map((p) => p.label)).toEqual([
      'About Us',
      'Contact',
      'Careers',
      'Privacy Policy',
      'Terms of Service',
      'Accessibility Statement',
    ]);
  });

  it('sends a visitor to Sign In for Support and Profile, returning to the support form', () => {
    renderNav();
    open();
    const panel = drawer();
    expect(within(panel).getByRole('link', { name: t.support }).getAttribute('href')).toBe(
      `/sign-in?next=${encodeURIComponent('/my-account/support')}`,
    );
    expect(within(panel).getByRole('link', { name: t.profile }).getAttribute('href')).toBe('/sign-in');
  });

  it('sends a signed-in customer to the support form and their account', () => {
    state.signedIn = true;
    state.customer = true;
    renderNav();
    open();
    const panel = drawer();
    expect(within(panel).getByRole('link', { name: t.support }).getAttribute('href')).toBe('/my-account/support');
    expect(within(panel).getByRole('link', { name: t.profile }).getAttribute('href')).toBe('/my-dashboard');
  });

  it('closes on the close button, the scrim and Escape, and restores page scrolling', () => {
    renderNav();
    open();
    expect(document.body.style.overflow).toBe('hidden');
    fireEvent.click(byLabel(content.header.closeNavigation));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.body.style.overflow).toBe('');

    open();
    fireEvent.click(document.querySelector('.mobile-nav__scrim') as HTMLElement);
    expect(screen.queryByRole('dialog')).toBeNull();

    open();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('navigates and closes when a link is chosen', () => {
    renderNav();
    open();
    fireEvent.click(within(drawer()).getByRole('link', { name: /Massage/ }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByTestId('path').textContent).toBe('/category/massage');
  });

  it('opens the home route from the logo', () => {
    renderNav();
    open();
    expect(within(drawer()).getByAltText(content.site.fullName).closest('a')?.getAttribute('href')).toBe('/');
  });
});

describe('MobileHeaderActions', () => {
  it('links Wishlist and Cart with no badge when the counts are zero', () => {
    const { container } = renderNav(<MobileHeaderActions />);
    expect(container.querySelector('[aria-label^="Wishlist"]')?.getAttribute('aria-label')).toBe(content.header.wishlist);
    expect(container.querySelector('[aria-label^="Cart"]')?.getAttribute('aria-label')).toBe(content.header.cart);
    expect(container.querySelector('sky-badge')).toBeNull();
  });

  it('shows the real wishlist and cart counts', () => {
    state.itemCount = 3;
    state.cartCount = 1;
    const { container } = renderNav(<MobileHeaderActions />);
    expect(container.querySelector('[aria-label^="Wishlist"]')?.getAttribute('aria-label')).toBe('Wishlist, 3 items');
    expect(container.querySelector('[aria-label^="Cart"]')?.getAttribute('aria-label')).toBe('Cart, 1 item');
    expect(Array.from(container.querySelectorAll('sky-badge')).map((b) => b.textContent)).toEqual(['3', '1']);
  });
});
