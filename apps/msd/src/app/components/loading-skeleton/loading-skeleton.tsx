import type { ReactElement } from 'react';
import './loading-skeleton.css';
import '../summary-panel/summary-panel.css';
import '../purchase-line-card/purchase-line-card.css';

/**
 * Loading placeholders built from `sky-skeleton` only. Each preset is one polite status region
 * (`label` is the screen-reader text, so a page keeps its own loading copy) and its skeletons are
 * decorative. A placeholder copies the structure and measurements of the thing it stands in for
 * (image ratio, rows, padding, gaps), so the page does not jump when the content arrives. Where
 * the real thing is plain DOM with its own classes (order receipt, purchase line), the skeleton
 * reuses those classes; the shared-ui cards are shadow DOM, so theirs are mirrored in the css.
 */
interface SkeletonProps {
  label: string;
}

const bone = { animated: true } as const;

/** What a card skeleton stands in for. `deal` = service offer card, `product` = product offer
 *  card (both `sky-product-card price-first`), `therapist` = `TherapistCard`. */
export type CardSkeletonKind = 'deal' | 'product' | 'therapist' | 'category' | 'post' | 'order';

/** The 3 / 2 image every product-card skeleton starts with. */
function CardMedia({ ratio }: { ratio?: string }) {
  return (
    <div className="skeleton-card__media" style={ratio ? { aspectRatio: ratio } : undefined}>
      <sky-skeleton {...bone} shape="none" height="100%" />
    </div>
  );
}

/** Price, old price and discount chip. */
function PriceRow() {
  return (
    <div className="skeleton-card__row">
      <sky-skeleton {...bone} variant="text" width="5rem" height="1.75rem" />
      <sky-skeleton {...bone} variant="text" width="3rem" />
      <sky-skeleton {...bone} shape="small" width="3rem" height="1.25rem" />
    </div>
  );
}

/** The row at the foot of an offer card: "Add to cart" and the wishlist heart (12px above 40px). */
function ActionRow() {
  return (
    <div className="skeleton-card__actions">
      <sky-skeleton {...bone} shape="full" width="8.5rem" height="2.5rem" />
      <sky-skeleton {...bone} variant="circle" height="2.5rem" />
    </div>
  );
}

/** Deal: media, price row, one-line title, member and place under a divider, action. */
function DealCardSkeleton() {
  return (
    <div className="skeleton-host">
      <div className="skeleton-card">
        <CardMedia />
        <div className="skeleton-card__body skeleton-card__body--divided">
          <PriceRow />
          <sky-skeleton {...bone} variant="text" width="85%" height="1.5rem" />
          <sky-skeleton {...bone} className="skeleton-narrow" variant="text" width="55%" height="1.5rem" />
          <div className="skeleton-card__place">
            <sky-skeleton {...bone} variant="text" width="60%" height="1.25rem" />
            <sky-skeleton {...bone} variant="text" width="40%" height="1.25rem" />
            <sky-skeleton {...bone} className="skeleton-narrow" variant="text" width="50%" height="1.25rem" />
          </div>
          <ActionRow />
        </div>
      </div>
    </div>
  );
}

/** Product: media, price row, two-line title, two-line description, business name, action. */
function ProductCardSkeleton() {
  return (
    <div className="skeleton-host">
      <div className="skeleton-card">
        <CardMedia />
        <div className="skeleton-card__body">
          <PriceRow />
          <div className="skeleton-card__group">
            <sky-skeleton {...bone} variant="text" lines={2} height="1.25rem" />
            <sky-skeleton {...bone} className="skeleton-narrow" variant="text" width="60%" height="1.25rem" />
            <sky-skeleton {...bone} variant="text" lines={2} />
            <sky-skeleton {...bone} className="skeleton-narrow" variant="text" width="80%" />
            <sky-skeleton {...bone} variant="text" width="50%" height="1.25rem" />
          </div>
          <ActionRow />
        </div>
      </div>
    </div>
  );
}

/** Therapist card: media, then member, name, city and distance, "From" price and the button
 *  (12 / 14px padding and 6px gaps, not the price-first body). The home rail's has no button. */
function TherapistCardSkeleton({ actions }: { actions: boolean }) {
  return (
    <div className="skeleton-host">
      <div className="skeleton-card">
        <CardMedia />
        <div className="skeleton-card__body skeleton-card__body--compact">
          <sky-skeleton {...bone} variant="text" width="45%" height="1.25rem" />
          <sky-skeleton {...bone} variant="text" width="70%" height="1.25rem" />
          <div className="skeleton-card__row skeleton-card__row--between">
            <sky-skeleton {...bone} variant="text" width="5rem" height="1.25rem" />
            <sky-skeleton {...bone} variant="text" width="3.5rem" height="1.25rem" />
          </div>
          <sky-skeleton {...bone} variant="text" width="40%" height="1.5rem" />
          {actions && <sky-skeleton {...bone} shape="full" width="9rem" height="2.5rem" />}
        </div>
      </div>
    </div>
  );
}

/** `sky-category-card`: square rounded image with a heading and a subheading below. */
function CategoryCardSkeleton() {
  return (
    <div className="skeleton-category">
      <div className="skeleton-category__media">
        <sky-skeleton {...bone} shape="large" height="100%" />
      </div>
      <sky-skeleton {...bone} variant="text" width="60%" height="1.25rem" />
      <sky-skeleton {...bone} variant="text" width="85%" />
    </div>
  );
}

/** Blog `post-card`: 16 / 10 cover, date, title, category. */
function PostCardSkeleton() {
  return (
    <div className="skeleton-card skeleton-card--post">
      <CardMedia ratio="16 / 10" />
      <div className="skeleton-card__body skeleton-card__body--tight">
        <sky-skeleton {...bone} variant="text" width="30%" />
        <sky-skeleton {...bone} variant="text" lines={2} height="1.25rem" />
        <sky-skeleton {...bone} variant="text" width="40%" />
      </div>
    </div>
  );
}

/** One purchase line (`PurchaseLineCard`): 96px image (not in a receipt); kind chip, name,
 *  member and duration on the left, the price on the right. `controls` = the cart's select box and
 *  quantity row (and no duration line, as the real line shows with a quantity). */
export function PurchaseLineSkeleton({ media = true, controls = false }: { media?: boolean; controls?: boolean }) {
  return (
    <div className="purchase-line">
      {controls && (
        <div className="purchase-line__select skeleton-select">
          <sky-skeleton {...bone} shape="extra-small" width="1.125rem" height="1.125rem" />
        </div>
      )}
      {media && (
        <div className="purchase-line__media">
          <sky-skeleton {...bone} shape="none" height="96px" />
        </div>
      )}
      <div className="purchase-line__body">
        <div className="purchase-line__top">
          <div className="purchase-line__details">
            <sky-skeleton {...bone} shape="full" width="4rem" height="1.25rem" />
            <sky-skeleton {...bone} variant="text" width="70%" height="1.25rem" />
            <sky-skeleton {...bone} variant="text" width="50%" />
            {!controls && <sky-skeleton {...bone} variant="text" width="25%" />}
          </div>
          <sky-skeleton {...bone} variant="text" width="4rem" height="1.5rem" />
        </div>
        {controls && (
          <div className="purchase-line__bottom">
            <sky-skeleton {...bone} shape="full" width="11rem" height="2.5rem" />
            <div className="purchase-line__actions">
              <sky-skeleton {...bone} shape="full" width="9rem" height="2.5rem" />
              <sky-skeleton {...bone} shape="full" width="6.5rem" height="2.5rem" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Customer order (`SummaryPanel` receipt): order number and status, its lines, total, action. */
function OrderCardSkeleton() {
  return (
    <div className="summary-panel">
      <div className="summary-panel__head">
        <sky-skeleton {...bone} variant="text" width="10rem" height="1.5rem" />
        <div className="summary-panel__meta">
          <sky-skeleton {...bone} variant="text" width="6rem" />
          <sky-skeleton {...bone} shape="full" width="5rem" height="1.5rem" />
        </div>
      </div>
      <div className="purchase-lines purchase-lines--receipt">
        <PurchaseLineSkeleton media={false} />
        <PurchaseLineSkeleton media={false} />
      </div>
      <div className="summary-panel__row summary-panel__total">
        <sky-skeleton {...bone} variant="text" width="5rem" />
        <sky-skeleton {...bone} variant="text" width="5rem" height="2rem" />
      </div>
      <div className="summary-panel__actions summary-panel__actions--inline">
        <sky-skeleton {...bone} shape="full" width="8rem" height="2.5rem" />
      </div>
    </div>
  );
}

const CARDS: Record<CardSkeletonKind, (props: { actions: boolean }) => ReactElement> = {
  deal: DealCardSkeleton,
  product: ProductCardSkeleton,
  therapist: TherapistCardSkeleton,
  category: CategoryCardSkeleton,
  post: PostCardSkeleton,
  order: OrderCardSkeleton,
};

/** One card skeleton, for a page whose grid has its own classes (wishlist, vendor tabs). */
export function CardSkeleton({ card, actions = true }: { card: CardSkeletonKind; actions?: boolean }) {
  const Card = CARDS[card];
  return <Card actions={actions} />;
}

/** Card placeholders in the `CardGrid` grid (272px columns; `list` = one per row, offer cards
 *  then lay out horizontally like `layout="horizontal"`; `compact` = small text-only tiles;
 *  `rail` = one row of 272px slides, as the home card rails). */
export function CardGridSkeleton({
  label,
  card,
  count = 8,
  layout = 'grid',
  actions = true,
}: SkeletonProps & {
  card: CardSkeletonKind;
  count?: number;
  layout?: 'grid' | 'list' | 'compact' | 'rail';
  /** False for cards shown without their button row (the home therapist rail). */
  actions?: boolean;
}) {
  // A rail is a row of 272px slides (the card rail), not the wrapping grid.
  const base = layout === 'rail' ? 'loading-skeleton loading-skeleton--rail' : 'card-grid__list loading-skeleton';
  const modifier = layout === 'grid' || layout === 'rail' ? '' : ` card-grid__list--${layout}`;
  return (
    <div className={`${base}${modifier}`} role="status" aria-busy="true">
      <span className="sr-only">{label}</span>
      {Array.from({ length: count }, (_, i) =>
        layout === 'compact' ? (
          <div key={i} className="skeleton-card__body skeleton-card__body--tile">
            <sky-skeleton {...bone} variant="text" width="60%" height="1.25rem" />
            <sky-skeleton {...bone} variant="text" />
          </div>
        ) : (
          <CardSkeleton key={i} card={card} actions={actions} />
        ),
      )}
    </div>
  );
}

/** A text page: heading line, then paragraph lines. */
export function PageSkeleton({ label }: SkeletonProps) {
  return (
    <div className="loading-skeleton loading-skeleton--page" role="status" aria-busy="true">
      <span className="sr-only">{label}</span>
      <sky-skeleton {...bone} variant="text" width="40%" height="2rem" />
      <sky-skeleton {...bone} variant="text" lines={5} />
      <sky-skeleton {...bone} shape="large" height="10rem" />
    </div>
  );
}
