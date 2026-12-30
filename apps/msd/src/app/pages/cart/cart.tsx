import { createElement, memo, useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { FilledButton, OutlinedButton, Icon } from '@skylabs-monorepo/shared-ui/react';
import { useAuth } from '@skylabs-monorepo/shared-auth/react';
import { getCart, updateCartItemQuantity, removeCartItem, clearCart, type Cart as CartData, type CartItem } from '../../../api/cart';
import { addToWishlist, addProductToWishlist } from '../../../api/wishlist';
import { ApiRequestError } from '../../../api/rbac/client';
import { fillTemplate, formatINR } from '../../../utils/format';
import { lineFromCartItem } from '../../../utils/cart-items';
import { PurchaseLineCard, PurchaseLineList, SelectAllLines } from '../../components/purchase-line-card/purchase-line-card';
import { PageSection } from '../../components/page-section/page-section';
import { SplitLayout } from '../../components/split-layout/split-layout';
import { SectionHead } from '../../components/section-head/section-head';
import { ListingToolbar } from '../../components/listing-toolbar/listing-toolbar';
import { QuantityStepper } from '../../components/quantity-stepper/quantity-stepper';
import { StatusPanel } from '../../components/status-panel/status-panel';
import { SummaryPanel } from '../../components/summary-panel/summary-panel';
import { showSnackbar } from '../../../snackbar/snackbar';
import content from '../../../content.json';
import { Seo } from '../../seo/seo';
import { CartPageSkeleton } from '../../components/loading-skeleton/page-skeletons';
const t = content.cart;
const errorText = (err: unknown, fallback: string) => (err instanceof ApiRequestError ? err.message : fallback);
const itemCount = (count: number) => (count === 1 ? t.itemCountOne : fillTemplate(t.itemCountMany, { count: String(count) }));
const TITLE_ID = 'cart-title';
const SUMMARY_ID = 'cart-summary-title';
/** Quiet time after the last +/- click before the new quantity is sent. */
const QTY_DEBOUNCE_MS = 300;

interface PendingQty {
  timer?: ReturnType<typeof setTimeout>;
  /** Latest quantity the shopper asked for (already shown). */
  quantity: number;
  /** Server-confirmed quantity to fall back to if the update fails. */
  revert: number;
  /** Id of the request in flight; a response with another id is stale and ignored. */
  seq: number;
}

interface CartLineProps {
  item: CartItem;
  selected: boolean;
  onToggle: (itemId: string, checked: boolean) => void;
  onChangeQty: (itemId: string, quantity: number) => void;
  onRemove: (itemId: string) => void;
  onMoveToWishlist: (item: CartItem) => void;
}

/** One cart row. Memoised with stable callbacks so a quantity change re-renders only its own line. */
const CartLine = memo(function CartLine({ item, selected, onToggle, onChangeQty, onRemove, onMoveToWishlist }: CartLineProps) {
  const line = lineFromCartItem(item);
  return (
    <PurchaseLineCard
      line={line}
      select={createElement('md-checkbox', {
        checked: selected,
        'touch-target': 'wrapper',
        'aria-label': fillTemplate(t.selectItem, { title: line.title }),
        onChange: (e: ChangeEvent<HTMLElement & { checked: boolean }>) => onToggle(item.id, e.currentTarget.checked),
      })}
      quantity={
        <QuantityStepper
          value={item.quantity}
          onChange={(quantity) => onChangeQty(item.id, quantity)}
          label={t.quantity}
          groupLabel={`${t.quantityLabel} ${line.title}`}
          decreaseLabel={t.decreaseQuantity}
          increaseLabel={t.increaseQuantity}
        />
      }
      actions={
        <>
          {!item.therapistId &&
            createElement(
              'md-text-button',
              { 'aria-label': fillTemplate(t.moveToWishlistLabel, { title: line.title }), onClick: () => onMoveToWishlist(item) },
              <Icon slot="icon" aria-hidden="true">favorite</Icon>,
              <span className="purchase-line__action-label">{t.moveToWishlist}</span>,
            )}
          {createElement(
            'md-text-button',
            { 'aria-label': `${t.removeItem} ${line.title} ${t.fromCart}`, onClick: () => onRemove(item.id) },
            <Icon slot="icon" aria-hidden="true">delete_outline</Icon>,
            <span className="purchase-line__action-label">{t.removeItem}</span>,
          )}
        </>
      }
    />
  );
});

/**
 * Real, backend-driven cart. Deal/Product/Therapist are purchasable together in ONE cart, ONE
 * checkout, ONE order — there is no separate Deal Cart / Therapist Cart / Product Cart, and no
 * separate Booking flow (see CartItem's own "three shapes" schema doc comment in msd-api). Every
 * line — whichever kind — comes back from the same `GET /cart` call and renders as one
 * `PurchaseLineCard` with its member inside (item 2.1). Lines can be selected (one or all) and
 * removed together; deals and products can move to the wishlist (therapists have no wishlist).
 */
export function Cart() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [cart, setCart] = useState<CartData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => {
    setLoading(true);
    setError('');
    getCart(token)
      .then(({ data }) => setCart(data))
      .catch((err) => setError(errorText(err, t.error.load)))
      .finally(() => setLoading(false));
  }, [token]);
  useEffect(() => { load(); }, [load]);
  const items = cart?.items ?? [];
  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);
  const selectedItems = items.filter((item) => selected.has(item.id));
  const selectedIds = selectedItems.map((item) => item.id);
  const selectedUnits = selectedItems.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = selectedItems.reduce((sum, i) => sum + Number(i.unitPrice) * i.quantity, 0);
  const allSelected = items.length > 0 && selectedIds.length === items.length;
  const toggle = useCallback((itemId: string, checked: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (checked) next.add(itemId);
      else next.delete(itemId);
      return next;
    }), []);
  const toggleAll = (checked: boolean) => setSelected(new Set(checked ? items.map((item) => item.id) : []));
  const cartRef = useRef(cart);
  cartRef.current = cart;
  const pending = useRef(new Map<string, PendingQty>());
  const seqRef = useRef(0);
  useEffect(() => {
    const queue = pending.current;
    return () => queue.forEach((entry) => clearTimeout(entry.timer));
  }, []);
  /** Server cart in, but lines with a click still waiting keep the quantity the shopper sees. */
  const applyServerCart = useCallback((data: CartData) => {
    setCart({
      ...data,
      items: data.items.map((item) => {
        const wanted = pending.current.get(item.id);
        return wanted ? { ...item, quantity: wanted.quantity } : item;
      }),
    });
  }, []);
  const flushQty = useCallback(async (itemId: string) => {
    const entry = pending.current.get(itemId);
    if (!entry) return;
    const sent = entry.quantity;
    const seq = ++seqRef.current;
    entry.timer = undefined;
    entry.seq = seq;
    const isLatest = () => {
      const current = pending.current.get(itemId);
      return current?.seq === seq && current.quantity === sent;
    };
    try {
      const { data } = await updateCartItemQuantity(token, itemId, sent);
      if (!isLatest()) return;
      pending.current.delete(itemId);
      applyServerCart(data);
    } catch (err) {
      if (!isLatest()) return;
      pending.current.delete(itemId);
      setCart((prev) => prev && { ...prev, items: prev.items.map((i) => (i.id === itemId ? { ...i, quantity: entry.revert } : i)) });
      setError(errorText(err, t.error.updateQuantity));
    }
  }, [token, applyServerCart]);
  /** Shows the new quantity at once and sends only the last one after a short pause. */
  const changeQty = useCallback((itemId: string, quantity: number) => {
    if (quantity < 1) return;
    const entry = pending.current.get(itemId);
    const revert = entry?.revert ?? cartRef.current?.items.find((i) => i.id === itemId)?.quantity;
    if (revert === undefined) return;
    clearTimeout(entry?.timer);
    setError('');
    pending.current.set(itemId, { timer: setTimeout(() => flushQty(itemId), QTY_DEBOUNCE_MS), quantity, revert, seq: entry?.seq ?? 0 });
    setCart((prev) => prev && { ...prev, items: prev.items.map((i) => (i.id === itemId ? { ...i, quantity } : i)) });
  }, [flushQty]);
  const remove = useCallback(async (itemId: string) => {
    setError('');
    try {
      const { data } = await removeCartItem(token, itemId);
      clearTimeout(pending.current.get(itemId)?.timer);
      pending.current.delete(itemId);
      applyServerCart(data);
    }
    catch (err) { setError(errorText(err, t.error.removeItem)); }
  }, [token, applyServerCart]);
  const removeSelected = async () => {
    if (selectedIds.length === 0) return;
    setError('');
    setBusy(true);
    try {
      let latest: CartData | null = null;
      if (allSelected) latest = (await clearCart(token)).data;
      else for (const id of selectedIds) latest = (await removeCartItem(token, id)).data;
      if (latest) setCart(latest);
      setSelected(new Set());
      showSnackbar(fillTemplate(t.removedItems, { items: itemCount(selectedIds.length) }), { variant: 'success' });
    } catch (err) {
      setError(errorText(err, t.error.removeSelected));
      load();
    } finally { setBusy(false); }
  };
  const moveToWishlist = useCallback(async (item: CartItem) => {
    setError('');
    try {
      if (item.productId) await addProductToWishlist(token, item.productId);
      else if (item.dealId) await addToWishlist(token, item.dealId);
      else return;
      const { data } = await removeCartItem(token, item.id);
      clearTimeout(pending.current.get(item.id)?.timer);
      pending.current.delete(item.id);
      applyServerCart(data);
      showSnackbar(t.movedToWishlist, { variant: 'success', actionLabel: t.viewWishlist, onAction: () => navigate('/wishlist') });
    } catch (err) {
      setError(errorText(err, t.error.moveToWishlist));
    }
  }, [token, navigate, applyServerCart]);
  const doCheckout = () => {
    if (selectedIds.length === 0) return;
    navigate('/checkout', { state: { cartItemIds: selectedIds } });
  };
  const seo = <Seo title={content.meta.cart.title} description={content.meta.cart.description} path={content.meta.cart.path} noindex="follow" />;
  if (loading) return <CartPageSkeleton label={t.loading} />;
  const errorAlert = error && (
    <p className="error-state" role="alert">{error}</p>
  );
  if (items.length === 0) {
    return (
      <PageSection aria-labelledby={TITLE_ID}>
        {seo}
        <SplitLayout asideLabel={t.orderSummaryHeading}>
          {errorAlert}
          <StatusPanel
            id={TITLE_ID}
            icon="shopping_bag"
            tone="neutral"
            heading={t.emptyHeading}
            text={t.emptySubheading}
            actions={<FilledButton onClick={() => navigate('/deals')}>{t.emptyCtaLabel}</FilledButton>}
          />
        </SplitLayout>
      </PageSection>
    );
  }
  return (
    <PageSection aria-labelledby={TITLE_ID}>{seo}
      <SplitLayout asideLabel={t.orderSummaryHeading}
        aside={
          <SummaryPanel
            id={SUMMARY_ID}
            heading={t.orderSummaryHeading}
            rows={[{ label: `${t.subtotal} (${itemCount(selectedUnits)})`, value: formatINR(subtotal) }]}
            total={{ label: t.total, value: formatINR(subtotal) }}
            note={selectedIds.length === 0 ? t.selectToCheckout : t.serverPriceNote}
            actions={
              <>
                <FilledButton onClick={doCheckout} disabled={selectedIds.length === 0}>{t.checkoutCta}
                  <Icon slot="trailing-icon" aria-hidden="true">arrow_forward</Icon>
                </FilledButton>
                <OutlinedButton onClick={() => navigate('/')}>{t.continueBrowsing}</OutlinedButton>
              </>
            }
          />
        }
      >
        <div>
          <SectionHead id={TITLE_ID} as="h1" titleClassName="headline-medium" heading={t.title} subheading={itemCount(totalItems)} />
          {errorAlert}
          <div className="cart-selection">
            <ListingToolbar
              ariaLabel={t.selectionLabel}
              start={
                <SelectAllLines
                  checked={allSelected}
                  indeterminate={selectedIds.length > 0 && !allSelected}
                  label={fillTemplate(t.selectAll, { count: String(items.length) })}
                  onChange={toggleAll}
                />
              }
              end={createElement(
                'md-text-button',
                { disabled: selectedIds.length === 0 || busy, onClick: removeSelected },
                <Icon slot="icon" aria-hidden="true">
                  delete
                </Icon>,
                selectedIds.length > 0 ? fillTemplate(t.removeSelectedCount, { count: String(selectedIds.length) }) : t.removeSelected,
              )}
            />
          </div>
        </div>
        <h2 className="sr-only">{t.itemsAriaLabel}</h2>
        <PurchaseLineList>
          {items.map((item) => (
            <CartLine
              key={item.id}
              item={item}
              selected={selected.has(item.id)}
              onToggle={toggle}
              onChangeQty={changeQty}
              onRemove={remove}
              onMoveToWishlist={moveToWishlist}
            />
          ))}
        </PurchaseLineList>
      </SplitLayout>
    </PageSection>
  );
}
export default Cart;
