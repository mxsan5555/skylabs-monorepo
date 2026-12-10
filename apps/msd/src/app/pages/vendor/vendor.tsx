import { JsonLd } from '../../seo/json-ld';
import { useEffect, useMemo, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { FilledButton, OutlinedIconButton, Icon, Divider, Radio, ChipSet, FilterChip, SuggestionChip, Tabs, PrimaryTab, OutlinedTextField, } from '@skylabs-monorepo/shared-ui/react';
import { useAuth } from '@skylabs-monorepo/shared-auth/react';
import { signInPathWithReturnTo } from '../../../auth/role-routing';
import { getCatalogVendor, listCatalogDeals, listCatalogProducts, type CatalogVendorDetail, type CatalogVendorBranch, type CatalogDeal, type CatalogProduct, type CatalogVendorTherapist, type CatalogOpeningHours, } from '../../../api/catalog';
import { ApiRequestError } from '../../../api/rbac/client';
import { addCartItem } from '../../../api/cart';
import { useWishlist } from '../../../wishlist/wishlist-context';
import { useVisitorLocation } from '../../../location/location-context';
import { haversineKm, type Coordinates } from '../../../location/geo';
import { lowestPackagePrice } from '../../components/therapist-card/therapist-card';
import { Breadcrumb } from '../../components/breadcrumb';
import { DurationPackageSelector } from '../../components/duration-package-selector';
import { useDealPurchaseSelection } from '../../../hooks/use-deal-purchase-selection';
import { useTherapistPurchaseSelection } from '../../../hooks/use-therapist-purchase-selection';
import { formatINR, pluralize, formatTime12h, formatStreetAddress } from '../../../utils/format';
import { resolveDealMedia, resolveTherapistMedia, resolveVendorMedia, primaryImage } from '../../../utils/media';
import { showSnackbar } from '../../../snackbar/snackbar';
import './vendor.css';
import content from '../../../content.json';
import { OfferCard } from '../../components/offer-card/offer-card';
const vendorContent = content.vendor;
const SITE_URL: string = (import.meta.env['VITE_SITE_URL'] as string | undefined) ?? '';
const TIME_SLOTS = content.category.timeSlots;
const DAY_ORDER = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
const DAY_LABELS = vendorContent.days;

/** Builds schema.org `OpeningHoursSpecification` entries from `Branch.openingHours`
 *  (`{ mon: { open: true, start: "09:00", end: "20:00" }, sun: { open: false }, ... }`) — skips
 *  closed/unset days. schema.org's own `opens`/`closes` fields are always 24-hour HH:MM, so this
 *  reads `start`/`end` directly (never the 12-hour display string). */
function buildOpeningHoursSpecification(hours: CatalogOpeningHours) {
  return DAY_ORDER
    .filter((day) => hours[day]?.open && hours[day]?.start && hours[day]?.end)
    .map((day) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: `https://schema.org/${DAY_LABELS[day]}`,
      opens: hours[day]!.start,
      closes: hours[day]!.end,
    }));
}
// ── Deal grouping: Category → Sub-category → one Deal per Service ─────────────
//
// Each Service now maps to exactly ONE Deal (DealPackage is the child table holding every
// duration/price option — see DealPackage's schema doc comment in msd-api; the old
// sibling-Deal-rows-per-duration pattern no longer exists). This grouping exists purely to build
// Category/Sub-category section headers for display.
interface ServiceGroup {
  id: string;
  name: string;
  deal: CatalogDeal;
}
interface SubcategoryGroup {
  name: string | null;
  services: ServiceGroup[];
}
interface CategoryGroup {
  name: string;
  subcategories: SubcategoryGroup[];
}
function getOrCreate<K, V>(map: Map<K, V>, key: K, create: () => V): V {
  const existing = map.get(key);
  if (existing) return existing;
  const created = create();
  map.set(key, created);
  return created;
}
function groupServiceDeals(deals: CatalogDeal[]): CategoryGroup[] {
  const categories = new Map<string, Map<string, Map<string, ServiceGroup>>>();
  for (const deal of deals) {
    const categoryName = deal.category?.name ?? 'Other Services';
    const subKey = deal.subcategory?.name ?? '';
    const subMap = getOrCreate(categories, categoryName, () => new Map());
    const serviceMap = getOrCreate(subMap, subKey, () => new Map());
    getOrCreate(serviceMap, deal.id, () => ({ id: deal.id, name: deal.title, deal }));
  }
  return Array.from(categories.entries()).map(([name, subMap]) => ({
    name,
    subcategories: Array.from(subMap.entries()).map(([subKey, serviceMap]) => ({
      name: subKey === '' ? null : subKey,
      services: Array.from(serviceMap.values()),
    })),
  }));
}
/** Cheapest active package's price, for a listing card's "From ₹X" line — falls back to the
 *  Deal's own synced salePrice when it has no packages yet (a legacy/safety-net deal). */
function dealFromPrice(deal: CatalogDeal): number {
  if (deal.packages.length === 0) return Number(deal.salePrice);
  return Math.min(...deal.packages.map((p) => Number(p.sellingPrice)));
}
type VendorSection = 'deals' | 'products' | 'therapies';
/** The customer's "serviceable branch" — always the nearest branch to the visitor's location
 *  (`useVisitorLocation`: saved, browser or IP; no radius cutoff), falling back to the vendor's
 *  first active branch when there is no location or no branch has coordinates set yet. The
 *  customer never picks a branch manually — see this page's removed branch-tabs selector. */
/** Up to two capital letters from the business name, for the no-logo badge. */
export function vendorInitials(name: string | null | undefined): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? '').slice(0, 2)).toUpperCase() || '?';
}

export function resolveBranch(branches: CatalogVendorBranch[], coords: Coordinates | null): CatalogVendorBranch | null {
  if (branches.length === 0) return null;
  if (!coords) return branches[0];
  let nearest: CatalogVendorBranch | null = null;
  let nearestDistance = Infinity;
  for (const branch of branches) {
    if (branch.latitude == null || branch.longitude == null) continue;
    const distance = haversineKm(coords, { latitude: Number(branch.latitude), longitude: Number(branch.longitude) });
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearest = branch;
    }
  }
  return nearest ?? branches[0];
}
export function VendorPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const { has: isWishlisted, toggle: toggleWishlist, isPending: wishlistPending } = useWishlist();
  const { coords } = useVisitorLocation();
  const [vendor, setVendor] = useState<CatalogVendorDetail | null>(null);
  const [vendorLoading, setVendorLoading] = useState(true);
  const [heroFailed, setHeroFailed] = useState(false);
  const [vendorError, setVendorError] = useState('');
  const [activeSection, setActiveSection] = useState<VendorSection>('deals');
  const [serviceDeals, setServiceDeals] = useState<CatalogDeal[]>([]);
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [dealsLoading, setDealsLoading] = useState(true);
  const [dealsError, setDealsError] = useState('');
  const [productsLoading, setProductsLoading] = useState(true);
  const [activeCategoryName, setActiveCategoryName] = useState('all');
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);
  const [selectedTherapistCardId, setSelectedTherapistCardId] = useState<string | null>(null);
  useEffect(() => {
    setVendorLoading(true);
    setVendorError('');
    setVendor(null);
    setActiveSection('deals');
    getCatalogVendor(slug)
      .then(({ data }) => setVendor(data))
      .catch((err) => {
        if (err instanceof ApiRequestError && err.status === 404) {
          setVendor(null);
        } else {
          setVendorError(err instanceof ApiRequestError ? err.message : vendorContent.errors.loadVendor);
        }
      })
      .finally(() => setVendorLoading(false));
  }, [slug]);
  const selectedBranch = useMemo(
    () => resolveBranch(vendor?.branches ?? [], coords),
    [vendor, coords],
  );
  const resetSelection = () => {
    setActiveCategoryName('all');
    setSelectedServiceId(null);
    setSelectedTherapistCardId(null);
  };
  const handleSectionSelect = (section: VendorSection) => {
    setActiveSection(section);
    resetSelection();
  };
  useEffect(() => {
    if (!vendor) return;
    if (!selectedBranch) {
      setServiceDeals([]);
      setDealsLoading(false);
      return;
    }
    setDealsLoading(true);
    setDealsError('');
    listCatalogDeals({ vendorId: vendor.id, branchId: selectedBranch.id, pageSize: 100 })
      .then(({ data }) => setServiceDeals(data))
      .catch((err) => setDealsError(err instanceof ApiRequestError ? err.message : vendorContent.errors.loadServicesProducts))
      .finally(() => setDealsLoading(false));
  }, [vendor, selectedBranch?.id]);
  useEffect(() => {
    if (!vendor) return;
    setProductsLoading(true);
    listCatalogProducts({ vendorId: vendor.id, pageSize: 100 })
      .then(({ data }) => setProducts(data))
      .catch(() => setProducts([]))
      .finally(() => setProductsLoading(false));
  }, [vendor]);
  const categoryGroups = useMemo(() => groupServiceDeals(serviceDeals), [serviceDeals]);
  const categoryNames = useMemo(() => categoryGroups.map((c) => c.name), [categoryGroups]);
  const displayedCategoryGroups = activeCategoryName === 'all'
    ? categoryGroups
    : categoryGroups.filter((c) => c.name === activeCategoryName);
  const allServiceGroups = useMemo(
    () => categoryGroups.flatMap((c) => c.subcategories.flatMap((s) => s.services)),
    [categoryGroups],
  );
  const activeGroup = allServiceGroups.find((g) => g.id === selectedServiceId) ?? null;
  const activeTherapist = selectedBranch?.therapists.find((t) => t.id === selectedTherapistCardId) ?? null;
  const handleCategoryFilter = (name: string) => {
    setActiveCategoryName(name);
    setSelectedServiceId(null);
  };
  const handleServiceSelect = (group: ServiceGroup) => {
    setSelectedServiceId(group.id);
    setSelectedTherapistCardId(null);
  };
  const handleTherapistSelect = (therapistId: string) => {
    setSelectedTherapistCardId(therapistId);
    setSelectedServiceId(null);
  };
  const requireAuthOrRedirect = () => {
    if (isAuthenticated) return true;
    navigate(signInPathWithReturnTo(location));
    return false;
  };
  const toggleFavorite = (deal: CatalogDeal) => {
    if (!requireAuthOrRedirect()) return;
    void toggleWishlist(deal.id);
  };
  if (vendorLoading) {
    return <p className="loading-state"> {vendorContent.loading.vendor}</p>;
  }
  if (vendorError || !vendor) {
    return (
      <div className="vendor-page vendor-page--empty">
        <title>{vendorContent.notFound.metaTitle}</title>
        <sky-info-card
          icon="search_off"
          heading={vendorContent.notFound.heading}
          subheading={vendorError || vendorContent.notFound.subheading}
        />
        <FilledButton onClick={() => navigate('/explore')}> {vendorContent.notFound.cta}</FilledButton>
      </div>
    );
  }
  const canonicalUrl = `${SITE_URL}/vendor/${vendor.slug}`;
  const metaDescription = vendor.businessDescription
    ?? `Book deals at ${vendor.businessName}${vendor.city ? `, ${vendor.city}` : ''}.`;
  // Prefers the uploaded logo (VendorImage) over the legacy logoUrl column — see
  // resolveVendorMedia's own doc comment.
  const vendorLogo = primaryImage(resolveVendorMedia(vendor)) ?? null;
  return (
    <div id="main-content" className="vendor-page">
      <title>{`${vendor.businessName} | MSD`}</title>
      <meta name="description" content={metaDescription} />
      <link rel="canonical" href={canonicalUrl} />
      <meta property="og:type" content="business.business" />
      <meta property="og:title" content={`${vendor.businessName} | MSD`} />
      <meta property="og:description" content={metaDescription} />
      {vendorLogo && <meta property="og:image" content={vendorLogo} />}
      <meta property="og:url" content={canonicalUrl} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={`${vendor.businessName} | MSD`} />
      <meta name="twitter:description" content={metaDescription.slice(0, 155)} />
      {vendorLogo && <meta name="twitter:image" content={vendorLogo} />}
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'LocalBusiness',
          name: vendor.businessName,
          description: vendor.businessDescription ?? undefined,
          image: vendorLogo ?? undefined,
          url: canonicalUrl,
          address: {
            '@type': 'PostalAddress',
            streetAddress: selectedBranch?.address ?? vendor.address ?? undefined,
            addressLocality: selectedBranch?.city ?? vendor.city ?? undefined,
            addressRegion: selectedBranch?.state ?? vendor.state ?? undefined,
            addressCountry: 'IN',
          },
          openingHoursSpecification: selectedBranch?.openingHours
            ? buildOpeningHoursSpecification(selectedBranch.openingHours)
            : undefined,
        }}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE_URL}/` },
            { '@type': 'ListItem', position: 2, name: 'Explore', item: `${SITE_URL}/explore` },
            { '@type': 'ListItem', position: 3, name: vendor.businessName, item: canonicalUrl },
          ],
        }}
      />
      <Breadcrumb
        className="vendor-page__breadcrumb"
        items={[
          { label: vendorContent.breadcrumb.home, to: '/' },
          { label: vendorContent.breadcrumb.explore, to: '/explore' },
          { label: vendor.businessName },
        ]}
      />
      {/* The banner is the vendor's logo, full width behind the cards (the labelled copy is in the card
          below, so this one is decorative). With no logo, or one that fails to load, the plain band shows. */}
      <div className={`vendor-page__hero${vendorLogo && !heroFailed ? '' : ' vendor-page__hero--placeholder'}`} aria-hidden="true">
        {vendorLogo && !heroFailed && <img src={vendorLogo} alt="" loading="eager" onError={() => setHeroFailed(true)} />}
      </div>
      <div className={`vendor-page__body${activeSection === 'products' ? ' vendor-page__body--full-width' : ''}`}>
        <div className="vendor-page__main-card">
          <div className="vendor-page__company-row">
            <div className="vendor-page__company-info">
              <h1 className="vendor-page__company-name">{vendor.businessName}</h1>
              {vendor.businessDescription && (
                <p className="vendor-page__company-tagline">{vendor.businessDescription}</p>
              )}
              <div className="vendor-page__company-meta">
                {(selectedBranch?.address || selectedBranch?.city || vendor.city) && (
                  <span className="vendor-page__location-row">
                    <Icon aria-hidden="true" className="vendor-page__meta-icon">location_on</Icon>
                    {formatStreetAddress([selectedBranch?.address, selectedBranch?.city ?? vendor.city, selectedBranch?.state ?? vendor.state])}
                  </span>
                )}
              </div>
            </div>
            {vendorLogo ? (
              <img
                className="vendor-page__company-img"
                src={vendorLogo}
                alt={`${vendor.businessName} logo`}
                loading="eager"
              />
            ) : (
              <span className="vendor-page__company-img vendor-page__company-initials" aria-hidden="true">
                {vendorInitials(vendor.businessName)}
              </span>
            )}
          </div>

          {/* Opening hours — always rendered (never silently omitted) so a branch with no
              schedule set yet still tells the customer that, instead of just vanishing. Reads
              the customer's auto-resolved nearest branch's own `openingHours` object fresh on
              every render (never a hardcoded day/time literal) — the customer never picks a
              branch manually. */}
          <div className="vendor-page__hours-section">
            <h2 className="vendor-page__hours-title">{vendorContent.labels.workingHours}</h2>
            {selectedBranch?.openingHours && Object.keys(selectedBranch.openingHours).length > 0 ? (
              <div className="vendor-page__hours-grid">
                {DAY_ORDER.map((day) => {
                  const dayHours = selectedBranch.openingHours?.[day];
                  const closed = !dayHours || !dayHours.open || !dayHours.start || !dayHours.end;
                  return (
                    <div key={day} className="vendor-page__hours-row">
                      <span className="vendor-page__hours-day">{DAY_LABELS[day]}</span>
                      <span className="vendor-page__hours-time">
                        {closed ? vendorContent.labels.closed : `${formatTime12h(dayHours.start!)} – ${formatTime12h(dayHours.end!)}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="vendor-page__hours-empty">{vendorContent.labels.timingsNotAvailable}</p>
            )}
          </div>

          <Divider />

          {/* Deals / Products / Therapies — the customer's branch is auto-resolved from their
              location above, never picked manually, so this is the only tab switcher on the
              page. */}
          <div className="vendor-page__section-tabs-wrap">
            <Tabs
              className="vendor-page__section-tabs"
              onChange={(e) => handleSectionSelect(
                (['deals', 'products', 'therapies'] as const)[(e.target as unknown as { activeTabIndex: number }).activeTabIndex],
              )}
            >
              <PrimaryTab active={activeSection === 'deals'}>{vendorContent.tabs.deals}</PrimaryTab>
              <PrimaryTab active={activeSection === 'products'}>{vendorContent.tabs.products}</PrimaryTab>
              <PrimaryTab active={activeSection === 'therapies'}>{vendorContent.tabs.therapies}</PrimaryTab>
            </Tabs>
          </div>
          {activeSection === 'deals' && (
            <section className="vendor-page__section" aria-label={vendorContent.accessibility.services}>
              <h2 className="vendor-page__section-title"> {vendorContent.labels.selectService}</h2>
              {categoryNames.length > 1 && (
                <ChipSet aria-label={vendorContent.filters.filterByServiceCategory}>
                  <FilterChip
                    label={vendorContent.filters.all}
                    selected={activeCategoryName === 'all'}
                    onClick={() => handleCategoryFilter('all')}
                  />
                  {categoryNames.map((name) => (
                    <FilterChip
                      key={name}
                      label={name}
                      selected={activeCategoryName === name}
                      onClick={() => handleCategoryFilter(name)}
                    />
                  ))}
                </ChipSet>
              )}
              {dealsLoading ? (
                <p className="loading-state">{vendorContent.loading.services}</p>
              ) : dealsError ? (
                <p className="error-state" role="alert">{dealsError}</p>
              ) : displayedCategoryGroups.length === 0 ? (
                <p className="vendor-page__deal-empty"> {vendorContent.empty.noServices}</p>
              ) : (
                <div className="vendor-page__deal-groups">
                  {displayedCategoryGroups.map((cat) => {
                    const CategoryHeading = categoryNames.length > 1 ? 'h3' : null;
                    const SubHeading = CategoryHeading ? 'h4' : 'h3';
                    return (
                      <div key={cat.name} className="vendor-page__category-group">
                        {CategoryHeading && (
                          <CategoryHeading className="vendor-page__category-heading">{cat.name}</CategoryHeading>
                        )}
                        {cat.subcategories.map((sub) => (
                          <div key={sub.name ?? '__none__'} className="vendor-page__subcategory-group">
                            {sub.name && (
                              <SubHeading className="vendor-page__subcategory-heading">{sub.name}</SubHeading>
                            )}
                            <div
                              className="vendor-page__deal-list"
                              role="radiogroup"
                              aria-label={`${sub.name ?? cat.name} services`}
                            >
                              {sub.services.map((group) => {
                                const isSelected = group.id === selectedServiceId;
                                const deal = group.deal;
                                const fromPrice = dealFromPrice(deal);
                                const thumb = primaryImage(resolveDealMedia(deal));
                                return (
                                  <label
                                    key={group.id}
                                    htmlFor={`deal-${group.id}`}
                                    className={`vendor-page__deal-card${isSelected ? ' vendor-page__deal-card--selected' : ''}`}
                                  >
                                    <Radio
                                      id={`deal-${group.id}`}
                                      name="deal-selection"
                                      value={group.id}
                                      checked={isSelected}
                                      onChange={() => handleServiceSelect(group)}
                                    />
                                    {thumb && (
                                      <img
                                        className="vendor-page__deal-card-img"
                                        src={thumb}
                                        alt={deal.title}
                                        loading="lazy"
                                        width={120}
                                        height={80}
                                      />
                                    )}
                                    <div className="vendor-page__deal-card-body">
                                      <div className="vendor-page__deal-card-title">{group.name}</div>
                                      {deal.shortDescription && (
                                        <div className="vendor-page__deal-card-desc">{deal.shortDescription}</div>
                                      )}
                                      <div className="vendor-page__deal-card-meta">
                                        <ChipSet>
                                          {deal.packages.length > 1 && (
                                            <SuggestionChip label={`${deal.packages.length} packages`} />
                                          )}
                                        </ChipSet>
                                        <span className="vendor-page__deal-price">From {formatINR(fromPrice)}</span>
                                      </div>
                                    </div>
                                    <span
                                      onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
                                    >
                                      <OutlinedIconButton
                                        aria-label={isWishlisted(deal.id) ? 'Remove from wishlist' : 'Save to wishlist'}
                                        aria-pressed={isWishlisted(deal.id)}
                                        disabled={wishlistPending(deal.id)}
                                        onClick={() => toggleFavorite(deal)}
                                      >
                                        <Icon aria-hidden="true">{isWishlisted(deal.id) ? 'favorite' : 'favorite_border'}</Icon>
                                      </OutlinedIconButton>
                                    </span>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}
          {activeSection === 'products' && (
            <section className="vendor-page__section" aria-label={vendorContent.accessibility.products} >
              <h2 className="vendor-page__section-title">Products</h2>
              {productsLoading ? (
                <p className="loading-state">{vendorContent.loading.products}</p>
              ) : products.length === 0 ? (
                <p className="vendor-page__deal-empty">{vendorContent.empty.noProducts}</p>
              ) : (
                <ul className="vendor-page__product-grid">
                  {products.map((product) => (
                    <li key={product.id}>
                      <OfferCard
                        item={{ type: 'product', product }}
                        variant="outlined"
                        layout="vertical"
                      />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
          {activeSection === 'therapies' && (
            <section className="vendor-page__section" aria-label={vendorContent.accessibility.therapists}>
              <h2 className="vendor-page__section-title">Meet Our Therapists</h2>
              {selectedBranch && selectedBranch.therapists.length > 0 ? (
                <div className="vendor-page__deal-list" role="radiogroup" aria-label="Available therapists">
                  {selectedBranch.therapists.map((t) => {
                    const isSelected = t.id === selectedTherapistCardId;
                    const fromPrice = lowestPackagePrice(t.packages);
                    return (
                      <label
                        key={t.id}
                        htmlFor={`therapist-${t.id}`}
                        className={`vendor-page__deal-card${isSelected ? ' vendor-page__deal-card--selected' : ''}`}
                      >
                        <Radio
                          id={`therapist-${t.id}`}
                          name="therapist-selection"
                          value={t.id}
                          checked={isSelected}
                          onChange={() => handleTherapistSelect(t.id)}
                        />
                        {primaryImage(resolveTherapistMedia(t)) && (
                          <img
                            className="vendor-page__deal-card-img"
                            src={primaryImage(resolveTherapistMedia(t))}
                            alt=""
                            loading="lazy"
                            width={120}
                            height={80}
                          />
                        )}
                        <div className="vendor-page__deal-card-body">
                          <div className="vendor-page__deal-card-title">{t.therapistType}</div>
                          <div className="vendor-page__deal-card-desc">
                            {t.personName}
                            {t.specialization ? ` · ${t.specialization}` : ''}
                            {t.experienceYears != null ? ` · ${t.experienceYears} ${pluralize(t.experienceYears, 'year')} experience` : ''}
                          </div>
                          <div className="vendor-page__deal-card-meta">
                            <ChipSet>
                              {t.packages.length > 1 && (
                                <SuggestionChip label={`${t.packages.length} packages`} />
                              )}
                            </ChipSet>
                            <span className="vendor-page__deal-price">
                              {fromPrice != null ? `From ${formatINR(fromPrice)}` : 'Contact for pricing'}
                            </span>
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              ) : (
                <p className="vendor-page__deal-empty">{vendorContent.empty.noTherapists}</p>
              )}
            </section>
          )}
        </div>
        {activeSection !== 'products' && (
          <aside className="vendor-page__selection-card" aria-label={vendorContent.accessibility.yourSelection}>
            <h2 className="vendor-page__selection-title"> {vendorContent.labels.yourSelection}</h2>
            {activeGroup ? (
              <DealSelectionPanel
                key={activeGroup.id}
                group={activeGroup}
                requireAuthOrRedirect={requireAuthOrRedirect}
              />
            ) : activeTherapist ? (
              <TherapistSelectionPanel
                key={activeTherapist.id}
                therapist={activeTherapist}
                requireAuthOrRedirect={requireAuthOrRedirect}
              />
            ) : (
              <div className="vendor-page__selection-empty">
                <Icon aria-hidden="true" className="vendor-page__empty-icon">spa</Icon>
                <p>Select a deal or therapist to see packages and pricing.</p>
              </div>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}
/**
 * The stateful "package/price → Add to Cart" panel for one selected Deal — driven entirely by
 * the canonical `useDealPurchaseSelection` hook + `DurationPackageSelector` UI (the same ones
 * every other purchase entry point uses), keyed by `group.id` in the parent so switching services
 * fully resets this panel's local state. A service Deal is a normal purchasable OrderItem exactly
 * like a Product or Therapist — there is no Book Now path, only Add to Cart. There is deliberately
 * no in-flow "select a therapist" cross-selection — a Therapist is only ever selected by clicking
 * its own card (see `TherapistSelectionPanel` below).
 */
function DealSelectionPanel({
  group,
  requireAuthOrRedirect,
}: {
  group: ServiceGroup;
  requireAuthOrRedirect: () => boolean;
}) {
  const { token } = useAuth();
  const selection = useDealPurchaseSelection(group.deal);
  const { activePackage, unitPrice, missingSelection } = selection;
  const [qty, setQty] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [actionMessage, setActionMessage] = useState('');
  const [actionError, setActionError] = useState('');
  const total = activePackage ? unitPrice * qty : 0;
  const addToCart = async () => {
    if (!requireAuthOrRedirect()) return;
    if (missingSelection || !activePackage) {
      setActionError(missingSelection ?? 'Please select a duration.');
      setActionMessage('');
      return;
    }
    setActionError('');
    setActionMessage('');
    setSubmitting(true);
    try {
      await addCartItem(token, {
        dealId: group.deal.id,
        dealPackageId: activePackage.id,
        quantity: qty,
      });
      const durationLabel = ` — ${activePackage.durationMinutes} Minutes`;
      setActionMessage(`Added "${group.name}" to your cart.`);
      showSnackbar(`Added to cart: ${group.name}${durationLabel}`, { variant: 'success' });
    } catch (err) {
      const message = err instanceof ApiRequestError ? err.message : 'Unable to add item to cart.';
      setActionError(message);
      showSnackbar(message, { variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <>
      <div className="vendor-page__selected-deal">
        {primaryImage(resolveDealMedia(group.deal)) && (
          <img
            className="vendor-page__selected-thumb"
            src={primaryImage(resolveDealMedia(group.deal))}
            alt=""
            loading="lazy"
            width={52}
            height={52}
          />
        )}
        <div className="vendor-page__selected-info">
          <div className="vendor-page__selected-name">{group.name}</div>
        </div>
      </div>
      <Divider />
      <DurationPackageSelector selection={selection} />
      <Divider />
      <div className="vendor-page__stepper-row" role="group" aria-label="Quantity">
        <span className="vendor-page__stepper-label">Quantity</span>
        <div className="vendor-page__stepper-controls">
          <OutlinedIconButton
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            aria-label="Decrease quantity"
            disabled={qty === 1}
          >
            <Icon aria-hidden="true">remove</Icon>
          </OutlinedIconButton>
          <span className="vendor-page__qty" aria-live="polite" aria-atomic="true">{qty}</span>
          <OutlinedIconButton
            onClick={() => setQty((q) => q + 1)}
            aria-label="Increase quantity"
          >
            <Icon aria-hidden="true">add</Icon>
          </OutlinedIconButton>
        </div>
      </div>
      <div className="vendor-page__total-row">
        <span>Total</span>
        <strong className="vendor-page__total-amount">{formatINR(total)}</strong>
      </div>
      {missingSelection && <p className="field-hint" role="status">{missingSelection}</p>}
      {actionError && <p className="error-state" role="alert">{actionError}</p>}
      {actionMessage && <p className="field-hint" role="status">{actionMessage}</p>}
      <div className="vendor-page__cta-row">
        <FilledButton
          onClick={addToCart}
          disabled={submitting || !!missingSelection}
          aria-label={`Add ${group.name} to cart — ${formatINR(total)}`}
        >
          <Icon slot="icon" aria-hidden="true">shopping_bag</Icon>
          {submitting ? 'Adding…' : 'Add to Cart'}
        </FilledButton>
      </div>
      {(group.deal.shortDescription || group.deal.description) && (
        <>
          <Divider />
          {group.deal.shortDescription && (
            <p className="vendor-page__service-tagline">{group.deal.shortDescription}</p>
          )}
          {group.deal.description && (
            <sky-accordion>
              <sky-accordion-item header="Details" open>
                <p className="vendor-page__accordion-text">{group.deal.description}</p>
              </sky-accordion-item>
            </sky-accordion>
          )}
        </>
      )}
    </>
  );
}
/**
 * The stateful "package/price → Add to Cart" panel for one selected Therapist, added directly —
 * no Deal involved at all (see msd-api's CartItem "exactly one of three shapes" doc comment).
 * Mirrors `DealSelectionPanel` exactly (same layout, same CTA row) but sources its packages from
 * the Therapist's own `packages`, via the same `useTherapistPurchaseSelection`/
 * `DurationPackageSelector` pair every other Therapist purchase entry point uses. A Therapist is
 * a normal purchasable OrderItem exactly like a Deal or Product — there is no Book Now path.
 */
function TherapistSelectionPanel({
  therapist,
  requireAuthOrRedirect,
}: {
  therapist: CatalogVendorTherapist;
  requireAuthOrRedirect: () => boolean;
}) {
  const { token } = useAuth();
  const selection = useTherapistPurchaseSelection(therapist.packages);
  const { activePackage, unitPrice, missingSelection } = selection;
  const [qty, setQty] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [actionMessage, setActionMessage] = useState('');
  const [actionError, setActionError] = useState('');
  const displayName = `${therapist.therapistType} — ${therapist.personName}`;
  const total = activePackage ? unitPrice * qty : 0;
  const addToCart = async () => {
    if (!requireAuthOrRedirect()) return;
    if (missingSelection || !activePackage) {
      setActionError(missingSelection ?? 'Select a package.');
      setActionMessage('');
      return;
    }
    setActionError('');
    setActionMessage('');
    setSubmitting(true);
    try {
      await addCartItem(token, {
        therapistId: therapist.id,
        therapistPackageId: activePackage.id,
        quantity: qty,
      });
      setActionMessage(`Added "${displayName}" to your cart.`);
      const label = `${therapist.personName} — ${activePackage.durationMinutes} Minutes`;
      showSnackbar(`Added to cart: ${label}`, { variant: 'success' });
    } catch (err) {
      const message = err instanceof ApiRequestError ? err.message : 'Unable to add item to cart.';
      setActionError(message);
      showSnackbar(message, { variant: 'error' });
    } finally {
      setSubmitting(false);
    }
  };
  return (
    <>
      <div className="vendor-page__selected-deal">
        {primaryImage(resolveTherapistMedia(therapist)) && (
          <img
            className="vendor-page__selected-thumb"
            src={primaryImage(resolveTherapistMedia(therapist))}
            alt=""
            loading="lazy"
            width={52}
            height={52}
          />
        )}
        <div className="vendor-page__selected-info">
          <div className="vendor-page__selected-name">{displayName}</div>
        </div>
      </div>
      <Divider />
      <DurationPackageSelector selection={selection} emptyText={content.therapistDetail.noPackages} />
      <Divider />
      <div className="vendor-page__stepper-row" role="group" aria-label="Quantity">
        <span className="vendor-page__stepper-label">Quantity</span>
        <div className="vendor-page__stepper-controls">
          <OutlinedIconButton
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            aria-label="Decrease quantity"
            disabled={qty === 1}
          >
            <Icon aria-hidden="true">remove</Icon>
          </OutlinedIconButton>
          <span className="vendor-page__qty" aria-live="polite" aria-atomic="true">
            {qty}
          </span>
          <OutlinedIconButton
            onClick={() => setQty((q) => q + 1)}
            aria-label="Increase quantity"
          >
            <Icon aria-hidden="true">add</Icon>
          </OutlinedIconButton>
        </div>
      </div>
      <div className="vendor-page__total-row">
        <span>Total</span>
        <strong className="vendor-page__total-amount">{formatINR(total)}</strong>
      </div>
      {missingSelection && <p className="field-hint" role="status">{missingSelection}</p>}
      {actionError && <p className="error-state" role="alert">{actionError}</p>}
      {actionMessage && <p className="field-hint" role="status">{actionMessage}</p>}
      <div className="vendor-page__cta-row">
        <FilledButton
          onClick={addToCart}
          disabled={submitting || !!missingSelection}
          aria-label={`Add ${displayName} to cart — ${formatINR(total)}`}
        >
          <Icon slot="icon" aria-hidden="true">shopping_bag</Icon>
          {submitting ? 'Adding…' : 'Add to Cart'}
        </FilledButton>
      </div>
      {(therapist.specialization || therapist.bio) && (
        <>
          <Divider />
          {therapist.specialization && <p className="vendor-page__service-tagline">{therapist.specialization}</p>}
          {therapist.bio && (
            <sky-accordion>
              <sky-accordion-item header="About" open>
                <p className="vendor-page__accordion-text">{therapist.bio}</p>
              </sky-accordion-item>
            </sky-accordion>
          )}
        </>
      )}
    </>
  );
}
export default VendorPage;
