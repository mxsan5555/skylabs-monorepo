import { useMemo, useState, type ReactNode } from 'react';
import '@skylabs-monorepo/shared-ui/carousel';
import { OfferCard, offerTagFor, type OfferTag } from '../../components/offer-card/offer-card';
import { primaryImage, resolveDealMedia } from '../../../utils/media';
import { CardRail } from '../../components/card-rail/card-rail';
import { TherapistCard } from '../../components/therapist-card/therapist-card';
import { PageSection } from '../../components/page-section/page-section';
import { Seo } from '../../seo/seo';
import { faqPageJsonLd, itemListJsonLd, type JsonLdObject } from '../../seo/jsonld';
import { SITE_URL } from '../../seo/site-url';
import { dealPath, } from '../../seo/public-urls';
import { CategoryTiles } from './category-tiles';
import { DealsNearYou } from './deals-near-you';
import { HomeTagSections } from './home-tag-sections';
import { HomeHero } from './home-hero';
import { BannerSlot } from '../../components/banner-slot/banner-slot';
import { HowItWorks } from './how-it-works';
import { HomeFaq } from './home-faq';
import { TreatmentDirectory } from './treatment-directory';
import { HOME_RAIL_SIZE, useHomeCatalog, } from './home-data';
import { DEFAULT_RADIUS_KM } from '../../components/listing/listing-params';
import content from '../../../content.json';
import { RailSectionSkeleton } from '../../components/loading-skeleton/page-skeletons';
import './home.css';
import { useCatalogShell } from '../../../catalog/catalog-shell';
import { useVisitorLocation } from '../../../location/location-context';
import type { CatalogDeal, CatalogHomeTagSection, } from '../../../api/catalog';
const { home } = content;
const getDealTag = (tag?: string | null, labelOverride?: string): OfferTag | undefined => {
  const normalizedTag = typeof tag === 'string' && tag.trim() ? tag.trim() : undefined;
  if (!normalizedTag) { return undefined; }
  const normalizedKey = normalizedTag.toLowerCase();
  const mappedTag =
    normalizedKey === 'expire_soon' ? 'expire_soon' :
      normalizedKey === 'hot' || normalizedKey === 'hot_deal' ? 'hot' :
        normalizedKey === 'new' ? 'new' :
          normalizedKey === 'deal' ? 'deal' :
            undefined;
  return mappedTag ? offerTagFor(mappedTag, labelOverride) : undefined;
};
export function Home() {
  const { categories, status: shellStatus } = useCatalogShell();
  const { status: locationStatus, coords, city, label } = useVisitorLocation();
  const [dealsRadiusKm, setDealsRadiusKm] = useState(DEFAULT_RADIUS_KM);
  const catalog = useHomeCatalog(locationStatus === 'locating' ? undefined : coords, dealsRadiusKm);
  const ready = catalog.status === 'ready';
  const spotlight = useMemo(() => [...catalog.deals].sort((a, b) => (b.discountPercent ?? 0) - (a.discountPercent ?? 0))[0], [catalog.deals],);
  const jsonLd = useMemo(() => {
    const blocks: JsonLdObject[] = [];
    if (SITE_URL && catalog.deals.length > 0) {
      blocks.push(
        itemListJsonLd(
          SITE_URL,
          catalog.deals
            .slice(0, HOME_RAIL_SIZE)
            .map((d) => ({
              name: d.title,
              path: dealPath(d),
              price: Number(d.salePrice),
              image: primaryImage(resolveDealMedia(d)) || undefined,
            })),
        ),
      );
    }
    if (catalog.faqs.length > 0) blocks.push(faqPageJsonLd(catalog.faqs));
    return blocks.length > 0 ? blocks : undefined;
  }, [catalog.deals, catalog.faqs]);
  const renderDeal = (deal: CatalogDeal, tagInput?: string | number | CatalogHomeTagSection,): ReactNode => {
    const tagKey = typeof tagInput === 'object' && tagInput ? tagInput.tag : deal.tag;
    const tagLabel =
      typeof tagInput === 'string' ? tagInput
        : typeof tagInput === 'object' && tagInput ? tagInput.title : undefined;
    const tag = getDealTag(tagKey, tagLabel);
    return (
      <swiper-slide key={deal.id} className="card-rail__slide">
        <OfferCard
          slider
          item={{ type: 'deal', deal }}
          {...(tag ? { tag } : {})}
          variant="outlined"
          layout="vertical"
        />
      </swiper-slide>
    );
  };
  const renderDealSection = (id: string, heading: string, seeAllTo: string, tag: OfferTag, tone: 'tint' | 'surface' = 'surface',) => (
    <PageSection tone={tone} aria-labelledby={id}>
      <CardRail id={id} heading={heading} seeAll="See All Deals" seeAllTo={seeAllTo} >
        {catalog.deals
          .slice(0, HOME_RAIL_SIZE)
          .map((deal) => renderDeal(deal))}
      </CardRail>
    </PageSection>
  );
  return (
    <div className="home">
      <Seo title={content.meta.home.title} description={content.meta.home.description} path="/" jsonLd={jsonLd} />
      <HomeHero spotlight={ready ? spotlight : undefined} />
      <CategoryTiles categories={categories} loading={shellStatus === 'loading'} />
      <DealsNearYou
        status={catalog.status}
        error={catalog.error}
        deals={catalog.deals}
        categories={categories}
        renderDeal={renderDeal}
        hasCoords={coords != null}
        place={label ?? city}
        radiusKm={dealsRadiusKm}
        onWidenRadius={setDealsRadiusKm}
      />
      <HomeTagSections renderDeal={(deal, section) => renderDeal(deal, section)} />
      <HowItWorks />
      {catalog.therapistsStatus === 'loading' && <RailSectionSkeleton label={content.home.ui.messages.loading} card="therapist" />}
      {catalog.therapistsStatus === 'ready' && catalog.therapists.length > 0 && (
        <PageSection tone="tint" aria-labelledby="therapists-heading">
          <CardRail
            id="therapists-heading"
            heading={home.sections.therapists.heading}
            seeAll={home.sections.therapists.seeAll}
            seeAllTo={home.sections.therapists.seeAllTo}
          >
            {catalog.therapists.map((therapist) => (
              <swiper-slide key={therapist.id} className="card-rail__slide"><TherapistCard therapist={therapist} /> </swiper-slide>
            ))}
          </CardRail>
        </PageSection>
      )}
      <BannerSlot slot="HOME_AFTER_DEALS" />
      {catalog.productsStatus === 'loading' && <RailSectionSkeleton label={content.home.ui.messages.loading} card="product" />}
      {catalog.productsStatus === 'ready' && catalog.products.length > 0 && (
        <PageSection tone="tint" aria-labelledby="products-heading">
          <CardRail
            id="products-heading"
            heading={home.sections.featuredProducts.heading}
            seeAll={home.sections.featuredProducts.seeAll}
            seeAllTo={home.sections.featuredProducts.seeAllTo}
          >
            {catalog.products.map((product) => (
              <swiper-slide key={product.id} className="card-rail__slide">
                <OfferCard slider
                  item={{ type: 'product', product }}
                  variant="outlined"
                  layout="vertical"
                />
              </swiper-slide>
            ))}
          </CardRail>
        </PageSection>
      )}
      <BannerSlot slot="HOME_AFTER_PRODUCTS" />
      <TreatmentDirectory groups={catalog.popularTreatments} loading={!ready} />
      <HomeFaq faqs={catalog.faqs} loading={!ready} />
      <PageSection flush aria-labelledby="partner-heading">
        <sky-cta-banner
          color="inverse"
          icon={home.partnerBanner.icon}
          icon-style="tonal"
          icon-shape="full"
          cta-label={home.partnerBanner.cta}
          cta-href={home.partnerBanner.href}
          cta-icon="arrow_forward"
        >
          <h2 id="partner-heading" className="home-partner__title title-large">{home.partnerBanner.heading}</h2>
          <p className="home-partner__text body-large">{home.partnerBanner.body}</p>
        </sky-cta-banner>
      </PageSection>
    </div>
  );
}
export default Home;
