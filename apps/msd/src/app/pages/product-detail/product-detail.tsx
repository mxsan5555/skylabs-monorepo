import { JsonLd } from '../../seo/json-ld';
import { useEffect, useState } from 'react';
import { CardRail } from '../../components/card-rail/card-rail';
import { showSnackbar } from '../../../snackbar/snackbar';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { FilledButton, Icon, OutlinedIconButton, } from '@skylabs-monorepo/shared-ui/react';
import '@skylabs-monorepo/shared-ui/carousel';
import { useAuth } from '@skylabs-monorepo/shared-auth/react';
import { signInPathWithReturnTo } from '../../../auth/role-routing';
import { getCatalogProduct, listCatalogProducts, type CatalogProduct, } from '../../../api/catalog';
import { ApiRequestError } from '../../../api/rbac/client';
import { addCartItem } from '../../../api/cart';
import { SkyProductCardWC } from '../../components/sky-product-card-wc';
import { Breadcrumb } from '../../components/breadcrumb';
import { PageSection } from '../../components/page-section/page-section';
import { formatINR } from '../../../utils/format';
import { resolveProductMedia, primaryImage } from '../../../utils/media';
import DOMPurify from 'isomorphic-dompurify';
import { productPath } from '../../seo/public-urls';
import content from '../../../content.json';
import './product-detail.css';
import { BannerSlot } from '../../components/banner-slot/banner-slot';
import { OfferCard } from '../../components/offer-card/offer-card';
import { ProductPageSkeleton } from '../../components/loading-skeleton/page-skeletons';
const { products, productDetail } = content;
const SITE_URL = (import.meta.env['VITE_SITE_URL'] as string | undefined) ?? '';
/**
 * A single Product — GET /catalog/products/:id. Product is a fully independent,
 * directly-purchasable catalog entity now (see msd-api's Product schema doc comment), never a
 * Deal. Cannot be wishlisted — `WishlistItem` only supports a Deal (see its own schema doc
 * comment), matching today's status quo for a bare Product. Has no branch/location concept
 * (see msd-api's `PUBLIC_PRODUCT_SELECT` doc comment) — unlike a Deal, there is nothing to show
 * in a location/hours panel here.
 */
export function ProductDetail() {
  const { slug = '' } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { token, isAuthenticated } = useAuth();
  const [product, setProduct] = useState<CatalogProduct | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [related, setRelated] = useState<CatalogProduct[]>([]);
  const [activeImg, setActiveImg] = useState(0);
  const [qty, setQty] = useState(1);
  const [addError, setAddError] = useState('');
  const [addedToCart, setAddedToCart] = useState(false);
  const [copied, setCopied] = useState(false);
  
  useEffect(() => {
    // Guards against a slower, now-stale request (a quick back-to-back navigation between two
    // products, or React StrictMode's dev-only double-invoke) landing after a newer one and
    // overwriting fresh state with old data — the visible symptom of that race is exactly the
    // reported "blinking" (content → stale refetch flips loading back on → content again).
    let cancelled = false;

    if (!slug) {
      setProduct(null);
      setError(products.detail.errors.invalidProduct);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    setActiveImg(0);
    getCatalogProduct(slug)
      .then(({ data }) => { if (!cancelled) setProduct(data); })
      .catch((err: unknown) => {
        if (cancelled) return;

        if (err instanceof ApiRequestError && err.status === 404) {
          setProduct(null);
          return;
        }
        setError(err instanceof ApiRequestError ? err.message : products.detail.errors.loadProduct,);
      })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => {
      cancelled = true;
    };
  }, [slug]);
  useEffect(() => {
    if (!product) return;
    const canonical = productPath(product);
    if (canonical !== location.pathname) navigate(canonical, { replace: true });
  }, [product, location.pathname, navigate]);

  useEffect(() => {
    let cancelled = false;

    if (!product?.category?.id) {
      setRelated([]);
      return;
    }
    listCatalogProducts({ categoryId: product.category.id, pageSize: 7, })
      .then(({ data }) => {
        if (cancelled) return;
        setRelated(data
          .filter((item) => item.id !== product.id)
          .slice(0, 6),
        );
      })
      .catch(() => { if (!cancelled) setRelated([]); });

    return () => {
      cancelled = true;
    };
  }, [product]);
  if (loading) {
    return <ProductPageSkeleton label={products.detail.loading} />;
  }
  if (error || !product) {
    return (
      <div className="product-detail product-detail--empty">
        <title>{products.detail.notFound.metaTitle}</title>
        <sky-info-card
          icon="search_off"
          heading={products.detail.notFound.heading}
          subheading={error || products.detail.notFound.subheading}
        />
        <FilledButton onClick={() => navigate('/products')}>{products.detail.notFound.cta}</FilledButton>
      </div>
    );
  }
  const requireAuthOrRedirect = () => {
    if (isAuthenticated) { return true; }
    navigate(signInPathWithReturnTo(location));
    return false;
  };
  const name = product.name;
  const productMedia = resolveProductMedia(product);
  const gallery = productMedia.images;
  const video = productMedia.video;
const rawDescription = product.description ?? product.summary ?? '';
const sanitizedDescription = DOMPurify.sanitize(rawDescription, { USE_PROFILES: { html: true },
});
const plainTextDescription = DOMPurify.sanitize(rawDescription, {
  ALLOWED_TAGS: [],
  ALLOWED_ATTR: [],
}).replace(/\s+/g, ' ').trim();
  const salePrice = Number(product.price);
const originalPrice =
  product.originalPrice != null && product.originalPrice !== ''
    ? Number(product.originalPrice)
    : undefined;
  const productId = product.id;
  function showPrevImage() { setActiveImg((current) => (current - 1 + gallery.length) % gallery.length); }
  function showNextImage() { setActiveImg((current) => (current + 1) % gallery.length); }
  async function handleAddToCart() {
    if (!requireAuthOrRedirect()) { return; }
    setAddError('');
    try {
      await addCartItem(token, { productId, quantity: qty });
      setAddedToCart(true);
      showSnackbar(`Added "${product?.name ?? 'Product'}" to your cart.`, {
        variant: 'info',
        actionLabel: 'View Cart',
        onAction: () => navigate('/cart'),
      });
    } catch (err: unknown) {
      const message = err instanceof ApiRequestError ? err.message : products.detail.errors.addToCart;
      setAddError(message);
      showSnackbar(message, { variant: 'error' });
    }
  }
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href,);
      setCopied(true);
      setTimeout(() => { setCopied(false); }, 2000);
    } catch { setCopied(false); }
  }
  const seoName = name.length > 50 ? `${name.slice(0, 47)}…` : name;
const seoDesc = plainTextDescription
  ? `${plainTextDescription.slice(0, 120)} Shop now at MSD.`
  : `Shop ${name} at MSD.`;
  const canonicalUrl = `${SITE_URL}${productPath(product)}`;
  return (
    <div className="product-detail">
      <title>{`${seoName} | MSD`}</title>
      <meta name="description" content={seoDesc} />
      <link rel="canonical" href={canonicalUrl} />
      <meta property="og:type" content="product" />
      <meta property="og:title" content={name} />
      <meta property="og:description" content={plainTextDescription.slice(0, 155)} />
      {gallery[0] && (
        <meta
          property="og:image"
          content={gallery[0]}
        />
      )}

      <meta
        property="og:url"
        content={canonicalUrl}
      />

      <meta
        name="twitter:card"
        content="summary_large_image"
      />

      <meta
        name="twitter:title"
        content={name}
      />

      <meta
        name="twitter:description"
        content={plainTextDescription.slice(0, 155)}
      />

      {gallery[0] && (
        <meta
          name="twitter:image"
          content={gallery[0]}
        />
      )}

      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Product',
          name,
          description: plainTextDescription,
          image: gallery,
          brand: product.brand ? { '@type': 'Brand', name: product.brand, } : undefined,
          sku: product.id,
          offers: {
            '@type': 'Offer', price: salePrice, priceCurrency: 'INR',
            availability: 'https://schema.org/InStock',
            url: canonicalUrl,
            seller: { '@type': 'Organization', name: product.vendor?.businessName ?? 'MySpaDeal', },
          },
        }}
      />

      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/`, },
            { '@type': 'ListItem', position: 2, name: 'Products', item: `${SITE_URL}/products`, },
            { '@type': 'ListItem', position: 3, name, item: canonicalUrl, },
          ],
        }}
      />
      <Breadcrumb
        className="product-detail__breadcrumb"
        items={[
          { label: products.detail.breadcrumb.home, to: '/', },
          { label: products.detail.breadcrumb.products, to: '/products', },
          { label: name, },
        ]}
      />
      <PageSection aria-labelledby="product-title" className="product-detail__hero">
        <div className="product-detail__hero-grid">
          <div className="product-detail__gallery">
            <div className="product-detail__main-img-wrap">
              {gallery[activeImg] && (
                <img
                  key={activeImg}
                  className="product-detail__main-img"
                  src={gallery[activeImg]}
                  alt={product.imageAlt ?? name}
                  width={600}
                  height={600}
                />
              )}
              {product.discount && (
                <sky-badge
                  className="product-detail__badge"
                  variant="primary"
                  aria-label={`${product.discount}% ${products.detail.offSuffix}`}
                >
                  {product.discount}% {products.detail.offSuffix}
                </sky-badge>
              )}
    
              
            </div>
            {gallery.length > 1 && (
              <div
                className="product-detail__thumbs"
                aria-label={products.detail.gallery.thumbnailsLabel}
              >
                {gallery.map((img, index) => (
                  <button
                    key={img + index}
                    type="button"
                    className={`product-detail__thumb${index === activeImg ? ' product-detail__thumb--active' : ''}`}
                    onClick={() => setActiveImg(index)}
                    aria-label={`${products.detail.gallery.viewImage} ${index + 1}`}
                    aria-pressed={index === activeImg}
                  >
                    <img src={img} alt="" width={72} height={72} loading="lazy" />
                  </button>
                ))}
              </div>
            )}
            {video && (<video className="product-detail__video" controls src={video} />)}
          </div>
          <div className="product-detail__buy">
            <div className="product-detail__meta-row">
              {product.brand && (
                <sky-badge variant="secondary" size="small"> {product.brand}</sky-badge>)}
              {product.vendor?.businessName &&
                (product.vendor.slug ? (
                  <Link
                    to={`/vendor/${product.vendor.slug}`}
                    className="product-detail__vendor-link"
                  >
                    <sky-badge variant="primary" size="small">{product.vendor.businessName}</sky-badge>
                  </Link>
                ) : (
                  <sky-badge variant="primary" size="small">{product.vendor.businessName}</sky-badge>
                ))}
            </div>
            <h1 id="product-title" className="product-detail__title headline-medium">{name}</h1>
            <div className="product-detail__price-row">
              <span className="product-detail__price headline-medium">{formatINR(salePrice)}</span>
              {originalPrice !== undefined &&
                originalPrice !== salePrice && (
                  <s className="product-detail__original-price body-large"
                    aria-label={`${products.detail.originalPrice} ${formatINR(originalPrice)}`}
                  >{formatINR(originalPrice)}</s>
                )}
              {product.discount && (
                <sky-badge variant="error" size="small">{product.discount}% OFF</sky-badge>
              )}
            </div>
            <div
              className="product-detail__qty"
              role="group"
              aria-label={products.detail.quantityLabel}
            >
              <OutlinedIconButton
                aria-label={products.detail.decreaseQuantity}
                onClick={() => setQty((currentQty) => Math.max(1, currentQty - 1),)}
                disabled={qty <= 1}
              >
                <Icon aria-hidden="true">remove</Icon>
              </OutlinedIconButton>
              <span
                className="product-detail__qty-value title-medium"
                aria-live="polite"
                aria-atomic="true"
              >{qty}</span>
              <OutlinedIconButton
                aria-label={products.detail.increaseQuantity}
                onClick={() => setQty((currentQty) => Math.min(10, currentQty + 1),)}
                disabled={qty >= 10}
              >
                <Icon aria-hidden="true">add</Icon>
              </OutlinedIconButton>
            </div>
            <div className="product-detail__actions">
              <div className="product-detail__primary-actions">
                <FilledButton
                  className="product-detail__add-btn"
                  onClick={handleAddToCart}
                >
                  <Icon slot="icon" aria-hidden="true">{addedToCart ? 'check' : 'shopping_bag'}</Icon>
                  {addedToCart ? products.detail.addedToCart : products.detail.addToCart}
                </FilledButton>
                <OutlinedIconButton
                  className="product-detail__action-icon"
                  aria-label={copied ? products.detail.linkCopied : products.detail.copyProductLink}
                  onClick={copyLink}
                >
                  <Icon aria-hidden="true">{copied ? 'check' : 'link'}</Icon>
                </OutlinedIconButton>
              </div>
              {addError && (<p className="error-state" role="alert">{addError}</p>)}
              <div className="product-detail__secondary-actions">
                <span className="product-detail__stock body-medium">
                  <Icon aria-hidden="true" className="product-detail__stock-icon">check_circle</Icon>
                  {products.detail.inStock}
                </span>
              </div>
            </div>
          </div>
        </div>
      </PageSection>
      <PageSection tone="tint" aria-labelledby="product-details-heading" className="product-detail__details">
        <div className="product-detail__details-grid">
          <div className="product-detail__content">
            <h2 id="product-details-heading" className="product-detail__panel-heading title-large">
              {products.detail.detailsHeading}
            </h2>
           {sanitizedDescription && (
  <sky-accordion single className="product-detail__accordion">
    <sky-accordion-item header={products.detail.accordionSummary} open>
      <div
        className="product-detail__summary body-large"
        dangerouslySetInnerHTML={{
          __html: sanitizedDescription,
        }}
      />
    </sky-accordion-item>
  </sky-accordion>
)}
          </div>
          <aside className="product-detail__sidebar" aria-label="Seller and shipping">
            {product.vendor?.businessName && (
              <div className="product-detail__panel">
                <h3 className="product-detail__panel-heading title-medium">{products.detail.soldBy}</h3>
                <div className="product-detail__seller">
                  {product.vendor.logoUrl && (
                    <img className="product-detail__seller-logo" src={product.vendor.logoUrl} alt="" width={40} height={40} loading="lazy" />
                  )}
                  {product.vendor.slug ? (
                    <Link to={`/vendor/${product.vendor.slug}`} className="product-detail__seller-name title-medium">
                      {product.vendor.businessName}
                    </Link>
                  ) : (
                    <span className="product-detail__seller-name title-medium">{product.vendor.businessName}</span>
                  )}
                </div>
              </div>
            )}
            <div className="product-detail__panel">
              <h3 className="product-detail__panel-heading title-medium">{productDetail.shipping}</h3>
              <p className="product-detail__shipping-text body-medium">
                <Icon aria-hidden="true" className="product-detail__stock-icon">local_shipping</Icon>
                {productDetail.shippingText}
              </p>
            </div>
          </aside>
        </div>
      </PageSection>
{related.length > 0 && (
  <section
    className="product-detail__related"
    aria-labelledby="related-products-heading"
  >
    <div className="product-detail__related-inner">
      <CardRail
        id="related-products-heading"
        heading={products.detail.relatedProducts}
      >
        {related.map((item) => (
          <swiper-slide key={item.id} className="card-rail__slide">
            <OfferCard slider
              item={{ type: 'product', product: item }}
              variant="outlined"
              layout="vertical"
            />
          </swiper-slide>
        ))}
      </CardRail>
    </div>
  </section>
)}
      <BannerSlot slot="PRODUCT_BOTTOM" />
    </div>
  );
}
export default ProductDetail;
