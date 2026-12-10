import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import content from '../../../content.json';
import { readWishlistShape } from '../../../wishlist/wishlist-context';
import { PageSection } from '../page-section/page-section';
import { SplitLayout } from '../split-layout/split-layout';
import { FormPanel, FormPanelSection } from '../form-panel/form-panel';
import { FormField } from '../form-controls/form-controls';
import {
  CardGridSkeleton,
  CardSkeleton,
  PageSkeleton,
  PurchaseLineSkeleton,
  type CardSkeletonKind,
} from './loading-skeleton';
import '../card-grid/card-grid.css';
import '../split-layout/split-layout.css';
import '../../pages/wishlist/wishlist.css';
import '../../pages/vendor/vendor.css';
import '../../pages/my-account/my-account.css';
import '../../pages/blog-detail/blog-detail.css';
import '../../pages/product-detail/product-detail.css';
import '../detail-page/detail-page.css';
import '../../pages/showcase/showcase.css';

/**
 * Whole-page skeletons: the page's own chrome (heading, filters, columns) drawn with `sky-skeleton`
 * and the page's own layout classes, so each page's loading state is the shape of that page. They
 * serve two moments: the page's data is loading (the page renders one itself), and the page's
 * code chunk is loading (`RouteFallback` picks one from the URL). Both show the same thing, so a
 * refresh does not flash one placeholder and then another.
 */
const bone = { animated: true } as const;
const t = content.home.ui.messages;

/** A page heading and subheading, as `SectionHead as="h1"`. */
function HeadSkeleton() {
  return (
    <div className="skeleton-head">
      <sky-skeleton {...bone} variant="text" width="30%" height="2.5rem" />
      <sky-skeleton {...bone} variant="text" width="45%" height="1.25rem" />
    </div>
  );
}

/** Order detail: breadcrumb, the heading with its status, the order's lines beside the summary. */
export function OrderDetailPageSkeleton({ label }: { label: string }) {
  return (
    <PageSection>
      <sky-skeleton {...bone} variant="text" width="18rem" height="1.25rem" />
      <SplitLayout asideLabel={label} aside={<SummarySkeleton rows={3} />}>
        <HeadSkeleton />
        <sky-skeleton {...bone} variant="text" width="8rem" height="1.75rem" />
        <div className="purchase-lines" role="status" aria-busy="true">
          <span className="sr-only">{label}</span>
          {[0, 1].map((i) => (
            <PurchaseLineSkeleton key={i} />
          ))}
        </div>
      </SplitLayout>
    </PageSection>
  );
}

/** Order result (thank you / payment failed): the outcome panel beside the receipt. */
export function OrderResultPageSkeleton({ label }: { label: string }) {
  return (
    <PageSection>
      <SplitLayout
        asideLabel={label}
        aside={
          <SummarySkeleton rows={0} buttons={1}>
            <div className="purchase-lines purchase-lines--receipt">
              <PurchaseLineSkeleton media={false} />
              <PurchaseLineSkeleton media={false} />
            </div>
          </SummarySkeleton>
        }
      >
        <div role="status" aria-busy="true" className="skeleton-head-block">
          <span className="sr-only">{label}</span>
          <sky-skeleton {...bone} variant="circle" height="3rem" />
          <sky-skeleton {...bone} variant="text" width="50%" height="2.5rem" />
          <sky-skeleton {...bone} variant="text" lines={2} height="1.25rem" />
          <sky-skeleton {...bone} shape="large" height="7rem" />
          <sky-skeleton {...bone} shape="full" width="10rem" height="2.5rem" />
        </div>
      </SplitLayout>
    </PageSection>
  );
}

/** My account payments / invoices: the rows of the `entity-list` (name and details, status pill, link). */
export function EntityListSkeleton({ label, count = 4 }: { label: string; count?: number }) {
  return (
    <ul className="entity-list" role="status" aria-busy="true">
      <li className="sr-only">{label}</li>
      {Array.from({ length: count }, (_, i) => (
        <li key={i}>
          <div className="entity-list__item">
            <span className="role-list__name">
              <sky-skeleton {...bone} variant="text" width="70%" height="1.25rem" />
            </span>
            <sky-skeleton {...bone} shape="full" width="5rem" height="1.5rem" />
          </div>
          <sky-skeleton {...bone} variant="text" width="6rem" height="1rem" />
        </li>
      ))}
    </ul>
  );
}

/** Blog article: category chip, title and byline, the 16 / 9 cover, the body, the tags. */
export function BlogPostSkeleton({ label }: { label: string }) {
  return (
    <article className="post" aria-busy="true">
      <span className="sr-only" role="status">
        {label}
      </span>
      <header className="post__header">
        <sky-skeleton {...bone} shape="full" width="7rem" height="1.5rem" />
        <sky-skeleton {...bone} variant="text" lines={2} height="2.5rem" />
        <sky-skeleton {...bone} variant="text" width="16rem" height="1.25rem" />
      </header>
      <sky-skeleton {...bone} className="post__cover" shape="large" height="100%" />
      <div className="post__body">
        {[0, 1, 2].map((i) => (
          <sky-skeleton key={i} {...bone} variant="text" lines={4} height="1.25rem" />
        ))}
      </div>
    </article>
  );
}

/** A results page's head (breadcrumb, h1 with its description, sub-category chips) while its
 *  category or city loads; the listing band below is the real `ListingBody` in its loading state. */
export function ListingHeadSkeleton({ label }: { label: string }) {
  return (
    <PageSection stack>
      <span className="sr-only" role="status">
        {label}
      </span>
      <sky-skeleton {...bone} variant="text" width="18rem" height="1.25rem" />
      <HeadSkeleton />
      <div className="skeleton-chips">
        {[0, 1, 2, 3, 4].map((i) => (
          <sky-skeleton key={i} {...bone} shape="small" width="6rem" height="2rem" />
        ))}
      </div>
    </PageSection>
  );
}

/** Wishlist grid: the wishlist's own 4-column (3 in My account) grid, one skeleton per saved item
 *  of the last list this browser saw (deal or product, in order), so nothing extra is drawn. */
export function WishlistGridSkeleton({ label }: { label: string }) {
  return (
    <ul className="wishlist-grid" role="status" aria-busy="true">
      <li className="sr-only">{label}</li>
      {readWishlistShape().map((card, i) => (
        <li key={i} className="wishlist-grid__item">
          <CardSkeleton card={card} />
        </li>
      ))}
    </ul>
  );
}

export function WishlistPageSkeleton({ label, account = false }: { label: string; account?: boolean }) {
  return (
    <div className={`wishlist-page${account ? ' wishlist-page--account' : ''}`}>
      <div className="wishlist-page__inner">
        <sky-skeleton {...bone} variant="text" width="12rem" height="2.25rem" />
        <WishlistGridSkeleton label={label} />
      </div>
    </div>
  );
}

/** My orders: heading, the All / Cancelled chips, then one receipt per order. */
export function OrdersPageSkeleton({ label }: { label: string }) {
  return (
    <>
      <HeadSkeleton />
      <div className="skeleton-chips">
        <sky-skeleton {...bone} shape="small" width="4.5rem" height="2rem" />
        <sky-skeleton {...bone} shape="small" width="6rem" height="2rem" />
      </div>
      <CardGridSkeleton label={label} card="order" layout="list" count={3} />
    </>
  );
}

/** The order summary panel (`SummaryPanel`): heading, rows, total, optional note, stacked actions.
 *  `children` go between the heading and the rows (an order's lines). */
function SummarySkeleton({ rows = 1, note = false, buttons = 2, children }: { rows?: number; note?: boolean; buttons?: number; children?: ReactNode }) {
  return (
    <div className="summary-panel" aria-hidden="true">
      <div className="summary-panel__head">
        <sky-skeleton {...bone} variant="text" width="10rem" height="1.75rem" />
      </div>
      {children}
      <div className="summary-panel__rows">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="summary-panel__row">
            <sky-skeleton {...bone} variant="text" width="8rem" height="1.25rem" />
            <sky-skeleton {...bone} variant="text" width="4rem" height="1.25rem" />
          </div>
        ))}
        <div className="summary-panel__row summary-panel__total">
          <sky-skeleton {...bone} variant="text" width="3rem" height="1.5rem" />
          <sky-skeleton {...bone} variant="text" width="5rem" height="2rem" />
        </div>
      </div>
      {note && <sky-skeleton {...bone} variant="text" />}
      <div className="summary-panel__actions">
        {Array.from({ length: buttons }, (_, i) => (
          <sky-skeleton key={i} {...bone} shape="full" height="2.5rem" />
        ))}
      </div>
    </div>
  );
}

/** Cart: heading and the purchase lines beside the order summary. */
export function CartPageSkeleton({ label }: { label: string }) {
  return (
    <PageSection>
      <SplitLayout
        asideLabel={label}
        aside={<SummarySkeleton rows={1} note />}
      >
        <div className="skeleton-head-block">
          <HeadSkeleton />
          <sky-skeleton {...bone} shape="medium" height="3rem" />
        </div>
        <div className="purchase-lines" role="status" aria-busy="true">
          <span className="sr-only">{label}</span>
          {[0, 1, 2].map((i) => (
            <PurchaseLineSkeleton key={i} controls />
          ))}
        </div>
      </SplitLayout>
    </PageSection>
  );
}

/** A list/grid results page without a sidebar (explore): heading and a card grid of `card`. */
export function ListingPageSkeleton({ label, card = 'deal' }: { label: string; card?: CardSkeletonKind }) {
  return (
    <PageSection tone="tint" stack>
      <HeadSkeleton />
      <CardGridSkeleton label={label} card={card} count={8} />
    </PageSection>
  );
}

/** The profile form: its two real `FormPanel`s (contact details, delivery address) with the static
 *  headings, and a placeholder for each field and save button. */
export function ProfileFormSkeleton({ label }: { label: string }) {
  const { contact, address } = content.profileSettings;
  // The pincode field is taller (it carries a character counter).
  const field = (key: string, wide = false, height = '3.5rem') => (
    <FormField key={key} wide={wide}>
      <sky-skeleton {...bone} shape="extra-small" height={height} />
    </FormField>
  );
  const save = <sky-skeleton {...bone} shape="full" width="6rem" height="2.5rem" />;
  return (
    <>
      <span className="sr-only" role="status">
        {label}
      </span>
      <FormPanel id="contact-details-skeleton" heading={contact.heading} intro={contact.intro} actions={save}>
        <FormPanelSection>
          <div className="form-grid">{['name', 'email', 'phone'].map((k) => field(k))}</div>
        </FormPanelSection>
      </FormPanel>
      <FormPanel id="delivery-address-skeleton" heading={address.heading} intro={address.hint} actions={save}>
        <FormPanelSection>
          <div className="form-grid">
            {field('address', true)}
            {field('state')}
            {field('city')}
            {field('pincode', false, '4.75rem')}
          </div>
        </FormPanelSection>
      </FormPanel>
    </>
  );
}

/** Showcase: its own shell (quick-jump nav column, then the title bar and one `showcase__card` per
 *  component). The page is static, so this only shows while its code chunk loads. */
export function ShowcasePageSkeleton({ label }: { label: string }) {
  return (
    <div className="showcase-shell" role="status" aria-busy="true">
      <span className="sr-only">{label}</span>
      <nav className="showcase-nav" aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => (
          <sky-skeleton key={i} {...bone} variant="text" height="1.25rem" />
        ))}
      </nav>
      <div className="showcase" aria-hidden="true">
        <header className="showcase__bar">
          <div className="showcase__title">
            <sky-skeleton {...bone} variant="text" width="5rem" height="2.125rem" />
            <sky-skeleton {...bone} shape="full" width="2.5rem" height="1.5rem" />
          </div>
          <sky-skeleton {...bone} shape="full" width="6rem" height="2rem" />
        </header>
        {[
          ['9rem', ['6.75rem', '6.75rem', '3.5rem']],
          ['7rem', ['22rem']],
          ['8rem', ['39rem']],
        ].map(([title, rows]) => (
          <section key={title as string} className="showcase__card">
            <h2>
              <sky-skeleton {...bone} variant="text" width={title as string} height="1.25rem" />
            </h2>
            <div className="skeleton-showcase-rows">
              {(rows as string[]).map((height, i) => (
                <sky-skeleton key={i} {...bone} shape="large" height={height} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

/** A home card-rail section (heading, then a row of cards) while its data loads. */
export function RailSectionSkeleton({ label, card, tone = 'tint' }: { label: string; card: CardSkeletonKind; tone?: 'surface' | 'tint' }) {
  return (
    <PageSection tone={tone} stack>
      <sky-skeleton {...bone} variant="text" width="14rem" height="2rem" />
      <CardGridSkeleton label={label} card={card} count={4} layout="rail" actions={card !== 'therapist'} />
    </PageSection>
  );
}

/** Deal and therapist pages: the page's own layout (`detail-page__*`) with a skeleton for each block
 *  of loaded content: the hero (gallery, chips, title, price, packages, quantity, actions), the
 *  Details band (accordion with its real headings, Location and Hours panels), the vendor "About"
 *  band (deals) and the related rail. Optional sections (therapists rail, FAQs) are left out. */
export function DetailSkeleton({ label, kind = 'deal' }: { label: string; kind?: 'deal' | 'therapist' }) {
  const d = content.detailPage;
  const deal = content.dealDetail;
  const headers =
    kind === 'deal'
      ? [deal.sections.whatYouGet, deal.sections.howToRedeem, deal.sections.cancellation, deal.sections.finePrint]
      : [content.therapistDetail.about, content.therapistDetail.specialization, d.cancellationPolicy];
  return (
    <>
      <span className="sr-only" role="status">
        {label}
      </span>
      <PageSection stack>
        <sky-skeleton {...bone} variant="text" width="18rem" height="1.25rem" />
        <div className="detail-page__grid">
          <div className="detail-page__gallery">
            <sky-skeleton {...bone} className="detail-page__main-img-wrap" height="100%" shape="large" />
          </div>
          <div className="detail-page__buy">
            <sky-skeleton {...bone} shape="full" width="16rem" height="1.3rem" />
            <sky-skeleton {...bone} variant="text" width="80%" height="2.25rem" />
            <sky-skeleton {...bone} variant="text" lines={kind === 'deal' ? 2 : 1} height="1.25rem" />
            <sky-skeleton {...bone} variant="text" width="10rem" height="2.25rem" />
            <sky-skeleton {...bone} variant="text" width="9rem" height="1rem" />
            {[0, 1, 2].map((i) => (
              <sky-skeleton key={i} {...bone} shape="medium" height="3.5rem" />
            ))}
            <sky-skeleton {...bone} shape="full" height="2.5rem" />
            <sky-skeleton {...bone} variant="text" height="1.75rem" />
            <sky-skeleton {...bone} shape="full" height="2.5rem" />
          </div>
        </div>
      </PageSection>
      <PageSection tone="tint" stack>
        <div className="detail-page__grid">
          <div className="detail-page__content">
            <h2 className="detail-page__heading title-large">{d.details}</h2>
            <sky-accordion>
              {headers.map((header, i) => (
                <sky-accordion-item key={header} header={header} level={3} {...(i === 0 ? { open: true } : {})}>
                  {i === 0 && <sky-skeleton {...bone} variant="text" lines={3} />}
                </sky-accordion-item>
              ))}
            </sky-accordion>
          </div>
          <aside className="detail-page__aside" aria-hidden="true">
            <section className="detail-page__panel">
              <h3 className="detail-page__heading title-medium">{d.location}</h3>
              <sky-skeleton {...bone} variant="text" lines={2} height="1.25rem" />
              {kind === 'deal' && <sky-skeleton {...bone} shape="large" height="16.25rem" />}
              <sky-skeleton {...bone} shape="full" height="2.5rem" />
            </section>
            <section className="detail-page__panel">
              <h3 className="detail-page__heading title-medium">{d.hours}</h3>
              <sky-skeleton {...bone} variant="text" lines={7} height="1.3rem" />
            </section>
          </aside>
        </div>
      </PageSection>
      {kind === 'deal' && (
        <PageSection tone="tint">
          <sky-skeleton {...bone} shape="large" height="8.5rem" />
        </PageSection>
      )}
      <PageSection stack>
        <sky-skeleton {...bone} variant="text" width="14rem" height="2.5rem" />
        <CardGridSkeleton label="" card={kind === 'deal' ? 'deal' : 'therapist'} count={4} layout="rail" />
      </PageSection>
    </>
  );
}

/** Product page: the page's own layout (breadcrumb, gallery and buy column, the Details band with
 *  its sidebar panels, the related rail) with a `sky-skeleton` for each block of loaded content.
 *  The Details band keeps its static headings and the accordion shell; only the product's own
 *  content (description, seller, shipping line) is a placeholder. */
export function ProductPageSkeleton({ label }: { label: string }) {
  const { detail } = content.products;
  return (
    <div className="product-detail" aria-busy="true">
      <span className="sr-only" role="status">
        {label}
      </span>
      <div className="product-detail__breadcrumb">
        <sky-skeleton {...bone} variant="text" width="18rem" height="1.5rem" />
      </div>
      <PageSection className="product-detail__hero">
        <div className="product-detail__hero-grid">
          <div className="product-detail__gallery">
            <sky-skeleton {...bone} className="product-detail__main-img-wrap" height="100%" shape="extra-large" />
          </div>
          <div className="product-detail__buy">
            <div className="product-detail__meta-row">
              <sky-skeleton {...bone} shape="full" width="14rem" height="1.125rem" />
            </div>
            <div className="product-detail__title">
              <sky-skeleton {...bone} variant="text" lines={2} height="2.25rem" />
            </div>
            <div className="product-detail__price-row">
              <sky-skeleton {...bone} variant="text" width="12rem" height="2.4rem" />
            </div>
            <div className="product-detail__qty">
              <sky-skeleton {...bone} shape="full" width="9rem" height="2.5rem" />
            </div>
            <div className="product-detail__actions">
              <sky-skeleton {...bone} shape="full" height="3rem" />
              <sky-skeleton {...bone} variant="text" width="12rem" height="1.5rem" />
            </div>
          </div>
        </div>
      </PageSection>
      <PageSection tone="tint" className="product-detail__details">
        <div className="product-detail__details-grid">
          <div className="product-detail__content">
            <h2 className="product-detail__panel-heading">{detail.detailsHeading}</h2>
            <sky-accordion single className="product-detail__accordion">
              <sky-accordion-item header={detail.accordionSummary} open>
                <sky-skeleton {...bone} variant="text" lines={3} />
              </sky-accordion-item>
            </sky-accordion>
          </div>
          <div className="product-detail__sidebar">
            <div className="product-detail__panel">
              <h3 className="product-detail__panel-heading">{detail.soldBy}</h3>
              <sky-skeleton {...bone} shape="medium" height="2.5rem" />
            </div>
            <div className="product-detail__panel">
              <h3 className="product-detail__panel-heading">{content.productDetail.shipping}</h3>
              <sky-skeleton {...bone} shape="medium" height="1.5rem" />
            </div>
          </div>
        </div>
      </PageSection>
      <section className="product-detail__related">
        <div className="product-detail__related-inner">
          <sky-skeleton {...bone} variant="text" width="14rem" height="2.5rem" />
          <CardGridSkeleton label="" card="product" count={4} layout="rail" />
        </div>
      </section>
    </div>
  );
}

/** Vendor tab rows: the vendor page's own radio + image + text + price rows. */
export function VendorRowsSkeleton({ label, count = 3, grid = false }: { label: string; count?: number; grid?: boolean }) {
  return (
    <div className={grid ? 'vendor-page__product-grid' : 'vendor-page__deal-list'} role="status" aria-busy="true">
      <span className="sr-only">{label}</span>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="vendor-page__deal-card" aria-hidden="true">
          <sky-skeleton {...bone} variant="circle" width="1.5rem" height="1.5rem" />
          <sky-skeleton {...bone} shape="small" width="120px" height="80px" />
          <div className="vendor-page__deal-card-body">
            <sky-skeleton {...bone} variant="text" width="60%" height="1.25rem" />
            <sky-skeleton {...bone} variant="text" width="85%" />
            <sky-skeleton {...bone} shape="full" width="6rem" height="1.75rem" />
          </div>
          <sky-skeleton {...bone} variant="circle" width="2.5rem" height="2.5rem" />
        </div>
      ))}
    </div>
  );
}

/** Vendor page: breadcrumb, banner, the overlapping header card (name, logo, hours, tabs, rows)
 *  and the "Your selection" panel, in the vendor page's own layout classes. */
export function VendorPageSkeleton({ label }: { label: string }) {
  return (
    <div className="vendor-page" role="status" aria-busy="true">
      <span className="sr-only">{label}</span>
      <div className="vendor-page__breadcrumb" aria-hidden="true">
        <sky-skeleton {...bone} variant="text" width="20rem" height="1.5rem" />
      </div>
      <div className="vendor-page__hero vendor-page__hero--placeholder" aria-hidden="true">
        <sky-skeleton {...bone} shape="none" height="260px" />
      </div>
      <div className="vendor-page__body" aria-hidden="true">
        <div className="vendor-page__main-card">
          <div className="vendor-page__company-row">
            <div className="vendor-page__company-info">
              <sky-skeleton {...bone} variant="text" width="60%" height="2rem" />
              <sky-skeleton {...bone} variant="text" lines={2} />
              <sky-skeleton {...bone} variant="text" width="40%" />
            </div>
            <sky-skeleton {...bone} shape="medium" width="120px" height="80px" />
          </div>
          <div className="vendor-page__hours-section">
            <sky-skeleton {...bone} variant="text" width="9rem" />
            <div className="vendor-page__hours-grid">
              {Array.from({ length: 7 }, (_, i) => (
                <sky-skeleton key={i} {...bone} shape="medium" height="2.125rem" />
              ))}
            </div>
          </div>
          <div className="skeleton-chips">
            <sky-skeleton {...bone} variant="text" width="5rem" height="1.5rem" />
            <sky-skeleton {...bone} variant="text" width="5rem" height="1.5rem" />
            <sky-skeleton {...bone} variant="text" width="5rem" height="1.5rem" />
          </div>
          <div className="vendor-page__section">
            <sky-skeleton {...bone} variant="text" width="6rem" height="1.5rem" />
            <VendorRowsSkeleton label={label} count={3} />
          </div>
        </div>
        <div className="vendor-page__selection-card">
          <sky-skeleton {...bone} variant="text" width="50%" height="1.5rem" />
          <sky-skeleton {...bone} shape="large" height="10.9rem" />
        </div>
      </div>
    </div>
  );
}

/** The customer account shell (sidebar + content column) around a page skeleton. */
function AccountShellSkeleton({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="my-account-shell">
      <nav className="my-account-nav" aria-hidden="true">
        <div className="skeleton-nav">
          {Array.from({ length: 8 }, (_, i) => (
            <sky-skeleton key={i} {...bone} shape="medium" height="2.5rem" />
          ))}
        </div>
      </nav>
      <div className="my-account-shell__content" aria-label={label}>
        {children}
      </div>
    </div>
  );
}

/**
 * Suspense fallback while a lazy route's code chunk loads (and `RequireAuth`'s fallback while the
 * session is restored). It is not API loading: it only draws the page the URL will become, so the
 * page itself then shows the same skeleton until its data arrives.
 */
export function RouteFallback({ inShell = false }: { inShell?: boolean }) {
  const { pathname } = useLocation();
  const account = pathname === '/orders' || pathname === '/my-dashboard' || pathname.startsWith('/my-account');
  const page = routeSkeleton(pathname);
  // The account shell is drawn unless the shell itself is already on screen (its own Suspense).
  return account && !inShell ? <AccountShellSkeleton label={t.loading}>{page}</AccountShellSkeleton> : page;
}

function routeSkeleton(pathname: string): ReactNode {
  if (/\/wishlist$/.test(pathname)) {
    return <WishlistPageSkeleton label={content.wishlist.loading} account={pathname.startsWith('/my-account')} />;
  }
  if (pathname === '/showcase') return <ShowcasePageSkeleton label={t.loading} />;
  if (pathname === '/orders') return <OrdersPageSkeleton label={content.orders.loading} />;
  if (pathname === '/my-account' || pathname === '/my-account/profile') {
    return (
      <>
        <HeadSkeleton />
        <ProfileFormSkeleton label={content.profileSettings.loading} />
      </>
    );
  }
  if (/^\/orders\/[^/]+\/confirmation$/.test(pathname)) return <OrderResultPageSkeleton label={content.orders.loading} />;
  if (/^\/orders\/[^/]+$/.test(pathname)) return <OrderDetailPageSkeleton label={content.orders.loading} />;
  if (pathname === '/my-account/payments' || pathname === '/my-account/invoices') {
    return (
      <>
        <HeadSkeleton />
        <EntityListSkeleton label={t.loading} />
      </>
    );
  }
  if (/^\/blog\/[^/]+$/.test(pathname) && !pathname.startsWith('/blog/category/')) return <BlogPostSkeleton label={t.loading} />;
  if (/\/cart$/.test(pathname)) return <CartPageSkeleton label={content.cart.loading} />;
  if (pathname.startsWith('/vendor/')) return <VendorPageSkeleton label={t.loading} />;
  if (/^\/products\/[^/]+$/.test(pathname)) return <ProductPageSkeleton label={content.products.detail.loading} />;
  if (/^\/deal\/[^/]+$/.test(pathname)) return <DetailSkeleton label={t.loading} />;
  if (/^\/therapist\/[^/]+$/.test(pathname)) return <DetailSkeleton kind="therapist" label={t.loading} />;
  if (pathname === '/explore') return <ListingPageSkeleton label={t.loading} />;
  return <PageSkeleton label={t.loading} />;
}
