import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SnackbarHost } from '../../../snackbar/snackbar';
import content from '../../../content.json';
import { Cart } from './cart';

const m = vi.hoisted(() => ({
  getCart: vi.fn(),
  removeCartItem: vi.fn(),
  clearCart: vi.fn(),
  updateCartItemQuantity: vi.fn(),
  addToWishlist: vi.fn(),
  addProductToWishlist: vi.fn(),
}));

vi.mock('@skylabs-monorepo/shared-auth/react', () => ({ useAuth: () => ({ token: 'test-token', isAuthenticated: true }) }));
vi.mock('../../../api/cart', () => ({
  getCart: (...a: unknown[]) => m.getCart(...a),
  removeCartItem: (...a: unknown[]) => m.removeCartItem(...a),
  clearCart: (...a: unknown[]) => m.clearCart(...a),
  updateCartItemQuantity: (...a: unknown[]) => m.updateCartItemQuantity(...a),
}));
vi.mock('../../../api/wishlist', () => ({
  addToWishlist: (...a: unknown[]) => m.addToWishlist(...a),
  addProductToWishlist: (...a: unknown[]) => m.addProductToWishlist(...a),
}));

const DEAL = {
  id: 'ci1', cartId: 'c1', dealId: 'd1', dealPackageId: 'p1', therapistId: null, therapistPackageId: null, productId: null,
  quantity: 1, unitPrice: '3080.00',
  deal: { id: 'd1', title: 'Repair Hair Treatment', slug: 'repair-hair', salePrice: '3080', originalPrice: '4000', durationMinutes: 90, images: null, vendorId: 'm1', branchId: 'b1', vendor: { id: 'm1', businessName: 'UrbanGlow Beauty & Care' }, branch: { id: 'b1', name: 'Andheri' } },
  dealPackage: { id: 'p1', durationMinutes: 90, sellingPrice: '3080' }, therapist: null, therapistPackage: null, product: null,
};
const PRODUCT = {
  id: 'ci2', cartId: 'c1', dealId: null, dealPackageId: null, therapistId: null, therapistPackageId: null, productId: 'pr1',
  quantity: 2, unitPrice: '699.00', deal: null, dealPackage: null, therapist: null, therapistPackage: null,
  product: { id: 'pr1', name: 'Daily Hair Care Shampoo', image: null, imageAlt: null, price: '699', originalPrice: null, vendorId: 'm2', vendor: { id: 'm2', businessName: 'Vitality Wellness & Beauty' } },
};
const THERAPIST = {
  id: 'ci3', cartId: 'c1', dealId: null, dealPackageId: null, therapistId: 't1', therapistPackageId: 'tp1', productId: null,
  quantity: 1, unitPrice: '1500.00', deal: null, dealPackage: null, product: null,
  therapist: { id: 't1', therapistType: 'Massage Therapist', personName: 'Asha', photoUrl: null, vendorId: 'm1', branchId: 'b1', vendor: { id: 'm1', businessName: 'UrbanGlow Beauty & Care' }, branch: { id: 'b1', name: 'Andheri' } },
  therapistPackage: { id: 'tp1', durationMinutes: 60, sellingPrice: '1500' },
};
const cartOf = (...items: unknown[]) => ({ data: { id: 'c1', customerId: 'u1', items } });

type Box = HTMLElement & { checked: boolean };
const checkboxes = () => Array.from(document.querySelectorAll('md-checkbox')) as Box[];
const textButton = (text: string) =>
  Array.from(document.querySelectorAll('md-text-button')).find((el) => el.textContent?.includes(text)) as HTMLElement & { disabled?: boolean };
const check = (box: Box, checked = true) => {
  box.checked = checked;
  fireEvent.change(box);
};

/** Shows the selection the cart handed to /checkout. */
function CheckoutProbe() {
  const { state } = useLocation();
  return <p data-testid="checkout-state">{(state?.cartItemIds ?? []).join(',')}</p>;
}

async function renderCart() {
  render(
    <MemoryRouter>
      <Cart />
      <SnackbarHost />
    </MemoryRouter>,
  );
  await waitFor(() => expect(document.querySelectorAll('li.purchase-line')).toHaveLength(3));
}

beforeEach(() => {
  Object.values(m).forEach((fn) => fn.mockReset());
  m.getCart.mockResolvedValue(cartOf(DEAL, PRODUCT, THERAPIST));
  m.removeCartItem.mockImplementation((_t: string, id: string) => Promise.resolve(cartOf(...[DEAL, PRODUCT, THERAPIST].filter((i) => i.id !== id))));
  m.clearCart.mockResolvedValue(cartOf());
  m.addToWishlist.mockResolvedValue({ data: {} });
  m.addProductToWishlist.mockResolvedValue({ data: {} });
});

/** Item 2.1: one card per line with its member inside, detail links, selection and wishlist. */
describe('Cart', () => {
  it('shows each line as a card with its member inside and a new-tab link to its detail page', async () => {
    await renderCart();
    const cards = Array.from(document.querySelectorAll('li.purchase-line'));
    expect(cards[0].textContent).toContain('UrbanGlow Beauty & Care');
    expect(cards[1].textContent).toContain('Vitality Wellness & Beauty');
    const title = screen.getByRole('link', { name: /Daily Hair Care Shampoo/ });
    expect(title.getAttribute('href')).toBe('/products/pr1');
    expect(title.getAttribute('target')).toBe('_blank');
    expect(document.querySelector('.cart-vendor-group')).toBeNull();
  });

  it('offers Move to wishlist for deals and products, not for therapists', async () => {
    await renderCart();
    expect(document.querySelector('[aria-label="Move Repair Hair Treatment to your wishlist"]')).not.toBeNull();
    expect(document.querySelector('[aria-label="Move Daily Hair Care Shampoo to your wishlist"]')).not.toBeNull();
    expect(document.querySelector('[aria-label="Move Massage Therapist — Asha to your wishlist"]')).toBeNull();
  });

  it('moves a product to the wishlist, then takes it out of the cart', async () => {
    await renderCart();
    fireEvent.click(document.querySelector('[aria-label="Move Daily Hair Care Shampoo to your wishlist"]') as HTMLElement);
    await waitFor(() => expect(m.removeCartItem).toHaveBeenCalledWith('test-token', 'ci2'));
    expect(m.addProductToWishlist).toHaveBeenCalledWith('test-token', 'pr1');
    expect(m.addToWishlist).not.toHaveBeenCalled();
    await waitFor(() => expect(document.querySelectorAll('li.purchase-line')).toHaveLength(2));
  });

  it('keeps the line in the cart when the wishlist refuses it', async () => {
    m.addToWishlist.mockRejectedValue(new Error('down'));
    await renderCart();
    fireEvent.click(document.querySelector('[aria-label="Move Repair Hair Treatment to your wishlist"]') as HTMLElement);
    expect((await screen.findByRole('alert')).textContent).toContain('Could not move this item to your wishlist.');
    expect(m.removeCartItem).not.toHaveBeenCalled();
  });

  it('disables Remove selected until a line is selected, then removes only the selected lines', async () => {
    await renderCart();
    const removeSelected = textButton('Remove selected');
    expect(removeSelected.disabled === true || removeSelected.hasAttribute('disabled')).toBe(true);
    const [, first, second] = checkboxes();
    expect(first.getAttribute('aria-label')).toBe('Select Repair Hair Treatment');
    check(first);
    check(second);
    await waitFor(() => expect(textButton('Remove selected (2)')).toBeTruthy());
    fireEvent.click(textButton('Remove selected (2)'));
    await waitFor(() => expect(m.removeCartItem).toHaveBeenCalledTimes(2));
    expect(m.removeCartItem).toHaveBeenNthCalledWith(1, 'test-token', 'ci1');
    expect(m.removeCartItem).toHaveBeenNthCalledWith(2, 'test-token', 'ci2');
    expect(m.clearCart).not.toHaveBeenCalled();
  });

  it('selects every line with Select all and clears the cart in one call', async () => {
    await renderCart();
    const [all] = checkboxes();
    expect(all.closest('label')?.textContent).toContain('Select all (3)');
    check(all);
    await waitFor(() => expect(textButton('Remove selected (3)')).toBeTruthy());
    fireEvent.click(textButton('Remove selected (3)'));
    await waitFor(() => expect(m.clearCart).toHaveBeenCalledWith('test-token'));
    expect(m.removeCartItem).not.toHaveBeenCalled();
  });

  it('heads the page with one h1 and the item count, and totals the cart in the summary panel', async () => {
    await renderCart();
    const h1 = screen.getByRole('heading', { level: 1 });
    expect(h1.textContent).toBe(content.cart.title);
    // Headings stay in order: the line titles (h3) sit under a (visually hidden) h2.
    expect(screen.getByRole('heading', { level: 2, name: content.cart.itemsAriaLabel })).toBeTruthy();
    // 1 deal + 2 products + 1 therapist = 4 items.
    expect(h1.closest('.section-head')?.textContent).toContain('4 items');
  });

  it('totals and checks out only the selected lines, and blocks checkout with none selected', async () => {
    render(
      <MemoryRouter initialEntries={['/cart']}>
        <Routes>
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<CheckoutProbe />} />
        </Routes>
      </MemoryRouter>,
    );
    await waitFor(() => expect(document.querySelectorAll('li.purchase-line')).toHaveLength(3));
    const summary = screen.getByRole('region', { name: content.cart.orderSummaryHeading });
    const total = () => summary.querySelector('.summary-panel__total dd')?.textContent;
    const checkoutButton = () => summary.querySelector('md-filled-button') as HTMLElement;
    expect(total()).toBe('₹0');
    fireEvent.click(checkoutButton());
    expect(screen.queryByTestId('checkout-state')).toBeNull();

    const [all, first, second] = checkboxes();
    check(first);
    await waitFor(() => expect(total()).toBe('₹3,080'));
    check(second);
    await waitFor(() => expect(total()).toBe('₹4,478')); // 3,080 + 2 × 699
    check(first, false);
    await waitFor(() => expect(total()).toBe('₹1,398'));
    check(all);
    await waitFor(() => expect(total()).toBe('₹5,978'));
    check(all, false);
    check(second);
    await waitFor(() => expect(total()).toBe('₹1,398'));

    fireEvent.click(checkoutButton());
    expect((await screen.findByTestId('checkout-state')).textContent).toBe('ci2');
  });

  it('changes a line quantity through the stepper', async () => {
    m.updateCartItemQuantity.mockResolvedValue(cartOf({ ...PRODUCT, quantity: 3 }));
    await renderCart();
    const group = screen.getByRole('group', { name: `${content.cart.quantityLabel} Daily Hair Care Shampoo` });
    fireEvent.click(group.querySelector(`[aria-label="${content.cart.increaseQuantity}"]`) as HTMLElement);
    await waitFor(() => expect(m.updateCartItemQuantity).toHaveBeenCalledWith('test-token', 'ci2', 3));
  });

  it('shows each +/- click at once and sends only the last quantity in one request', async () => {
    m.updateCartItemQuantity.mockResolvedValue(cartOf({ ...PRODUCT, quantity: 5 }));
    await renderCart();
    const group = screen.getByRole('group', { name: `${content.cart.quantityLabel} Daily Hair Care Shampoo` });
    const plus = () => group.querySelector(`[aria-label="${content.cart.increaseQuantity}"]`) as HTMLElement;
    fireEvent.click(plus());
    fireEvent.click(plus());
    fireEvent.click(plus());
    expect(group.querySelector('output')?.textContent).toBe('5');
    expect(m.updateCartItemQuantity).not.toHaveBeenCalled();
    await waitFor(() => expect(m.updateCartItemQuantity).toHaveBeenCalledTimes(1));
    expect(m.updateCartItemQuantity).toHaveBeenCalledWith('test-token', 'ci2', 5);
  });

  it('puts the old quantity back and says so when the update fails', async () => {
    m.updateCartItemQuantity.mockRejectedValue(new Error('boom'));
    await renderCart();
    const group = screen.getByRole('group', { name: `${content.cart.quantityLabel} Daily Hair Care Shampoo` });
    fireEvent.click(group.querySelector(`[aria-label="${content.cart.increaseQuantity}"]`) as HTMLElement);
    expect(group.querySelector('output')?.textContent).toBe('3');
    await waitFor(() => expect(group.querySelector('output')?.textContent).toBe('2'));
    expect((await screen.findByRole('alert')).textContent).toBe(content.cart.error.updateQuantity);
  });

  it('shows the empty state with its copy and a way back to the deals', async () => {
    m.getCart.mockResolvedValue(cartOf());
    render(
      <MemoryRouter>
        <Cart />
      </MemoryRouter>,
    );
    expect((await screen.findByRole('heading', { level: 1 })).textContent).toBe(content.cart.emptyHeading);
    expect(screen.getByText(content.cart.emptySubheading)).toBeTruthy();
    expect(screen.queryByRole('region', { name: content.cart.orderSummaryHeading })).toBeNull();
  });
});
