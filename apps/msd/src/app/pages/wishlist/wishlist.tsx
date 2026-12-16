import { useLocation, useNavigate } from 'react-router-dom';
import { FilledButton, Icon } from '@skylabs-monorepo/shared-ui/react';
import { OfferCard } from '../../components/offer-card/offer-card';
import { PageSection } from '../../components/page-section/page-section';
import { SectionHead } from '../../components/section-head/section-head';
import { CardGrid } from '../../components/card-grid/card-grid';
import { StatusPanel } from '../../components/status-panel/status-panel';
import { useWishlist } from '../../../wishlist/wishlist-context';
import type { CatalogProduct } from '../../../api/catalog';
import type { WishlistProduct } from '../../../api/wishlist';
import content from '../../../content.json';
import { WishlistGridSkeleton } from '../../components/loading-skeleton/page-skeletons';

const { wishlist: wishlistContent } = content;

function toCatalogProduct(
  product: WishlistProduct,
): CatalogProduct {
  return {
    ...product,
    price: String(product.price),
    originalPrice:
      product.originalPrice == null
        ? null
        : String(product.originalPrice),
    description: product.description,
    summary: product.summary,
    category: product.category,
    subcategory: product.subcategory,
   mediaImages: product.mediaImages as CatalogProduct['mediaImages'],
    vendor: product.vendor
      ? {
          ...product.vendor,
          city: product.vendor.city ?? null,
          logoUrl: product.vendor.logoUrl ?? null,
        }
      : null,
  };
}
const TITLE_ID = 'wishlist-heading';

/** Saved deals and products. Inside My account the layout already provides the page band, so the
 *  standalone `/wishlist` route adds its own. Cards use the shared `CardGrid` (one column on a phone). */
export function Wishlist() {
  const { items, loading } = useWishlist();
  const navigate = useNavigate();
  const inAccount = useLocation().pathname.startsWith('/my-account');

  const cards = items.flatMap((item) => {
    if (item.deal && item.dealId) {
      return [<OfferCard key={item.id} slider item={{ type: 'deal', deal: item.deal }} variant="outlined" layout="vertical" />];
    }
    if (item.product && item.productId) {
      return [
        <OfferCard
          key={item.id}
          slider
          item={{ type: 'product', product: toCatalogProduct(item.product) }}
          variant="outlined"
          layout="vertical"
        />,
      ];
    }
    // Ignore incomplete wishlist entries
    return [];
  });

  const page = (
    <>
      <title>{content.meta.wishlist.title}</title>
      <meta name="description" content={content.meta.wishlist.description} />
      <meta name="robots" content="noindex" />
      <SectionHead as="h1" id={TITLE_ID} titleClassName="headline-medium" heading={wishlistContent.title} />
      <CardGrid
        fallback={
          loading ? (
            <WishlistGridSkeleton label={wishlistContent.loading} />
          ) : cards.length === 0 ? (
            <StatusPanel
              id="wishlist-empty"
              as="h2"
              icon="favorite_border"
              tone="neutral"
              heading={wishlistContent.emptyHeading}
              text={wishlistContent.emptySubheading}
              actions={
                <FilledButton onClick={() => navigate('/explore')}>
                  <Icon slot="icon" aria-hidden="true">
                    explore
                  </Icon>
                  {wishlistContent.emptyCtaLabel}
                </FilledButton>
              }
            />
          ) : undefined
        }
      >
        {cards}
      </CardGrid>
    </>
  );

  return inAccount ? page : <PageSection stack aria-labelledby={TITLE_ID}>{page}</PageSection>;
}

export default Wishlist;
