import { createElement, type ChangeEvent } from 'react';
import '@skylabs-monorepo/shared-ui';
import type { CatalogDealFacets, CatalogOfferTag, CatalogProductFacets } from '../../../api/catalog';
import { CheckboxFacet } from '../checkbox-facet/checkbox-facet';
import { PriceRangeField, type PriceRange } from '../price-range-field/price-range-field';
import content from '../../../content.json';
import './filter-panel.css';

type FilterPanelCopy = (typeof content)['category']['filterPanel'];
type TagLabels = (typeof content)['offerCard']['tags'];

export type ExploreChoice = 'all' | 'products' | 'deals';
const EXPLORE_CHOICES: ExploreChoice[] = ['all', 'deals', 'products'];

/** Any listing's facets: deal and therapist facets, product facets, or a mix (explore). */
export type ListingFacets = Partial<CatalogDealFacets & CatalogProductFacets>;

export interface FilterPanelProps {
  /** Picks the sections (PLANNING §4): deals = location, distance, price, tags, business,
   *  branches; products = category (with `onCategories`), price, tags, business; therapists = deals
   *  without tags; all (explore's mixed list) = location, distance, price. */
  kind: 'deals' | 'products' | 'therapists' | 'all';
  facets: ListingFacets | null;
  /** The listing is still loading: empty facet lists show a skeleton instead of nothing. */
  loading?: boolean;
  location: { city: string | null; hasCoords: boolean };
  onChangeLocation: () => void;
  /** The EFFECTIVE radius to show selected (PLANNING §4 Location, D40, ST-57): `0` is the
   *  explicit "Any distance" pick, `undefined` only when there's no location at all. Callers
   *  pass `effectiveRadiusKm(params.radius)` (`listing-params.ts`), never the raw URL value, so
   *  20 km shows selected even when the URL carries no `radius` param yet. */
  radiusKm?: number;
  onRadius: (km: number) => void;
  price: PriceRange;
  priceBounds: { min: number; max: number; step: number };
  onPrice: (range: PriceRange) => void;
  vendorIds: string[];
  onVendors: (ids: string[]) => void;
  branchIds: string[];
  onBranches: (ids: string[]) => void;
  tags: CatalogOfferTag[];
  onTags: (tags: CatalogOfferTag[]) => void;
  /** Products only: a Category section when given (the all-products page). */
  categoryIds?: string[];
  onCategories?: (ids: string[]) => void;
  /** Available cities (PLANNING §4 Location, D40, ST-58): a link to each city's own page, the
   *  current one (if any) marked — omitted when the caller has no city routing to offer (e.g.
   *  explore's merged "All" kind). */
  cityHref?: (city: string) => string;
  currentCitySlug?: string;
  /** Explore only: the Explore (All / Product / Deal) and Categories sections. Both write URL
   *  params through the page, so desktop and the mobile sheet share one state. */
  explore?: {
    kind: string;
    onKind: (kind: ExploreChoice) => void;
    categories: { slug: string; name: string }[];
    categorySlug?: string;
    onCategory: (slug: string | undefined) => void;
  };
  onClearAll: () => void;
  copy: FilterPanelCopy;
  tagLabels?: TagLabels;
}

const defaultTagLabels = content.offerCard.tags;

const textButton = (props: Record<string, unknown>, label: string) => createElement('md-text-button', props, label);

/** Groupon-style filter side panel: location, distance, category, price, tags, business and
 *  branch facets in an accordion, per `kind`. Raw M3 elements (radios, buttons) so tests can drive
 *  them directly. */
export function FilterPanel({
  kind,
  facets,
  loading = false,
  location,
  onChangeLocation,
  radiusKm,
  onRadius,
  price,
  priceBounds,
  onPrice,
  vendorIds,
  onVendors,
  branchIds,
  onBranches,
  tags,
  onTags,
  categoryIds = [],
  onCategories,
  cityHref,
  currentCitySlug,
  explore,
  onClearAll,
  copy,
  tagLabels = defaultTagLabels,
}: FilterPanelProps) {
  const countLabel = (count: number) => (count === 1 ? copy.countOne : copy.countMany.replace('{count}', String(count)));
  const located = kind !== 'products';
  const hasTags = kind === 'deals' || kind === 'products';
  const hasMembers = kind !== 'all';
  const hasBranches = kind === 'deals' || kind === 'therapists';
  const facetCopy = { showMore: copy.showMore, showLess: copy.showLess, countLabel };
  const distance = facets?.distance ?? [];
  const facetSkeleton = loading && !facets ? <sky-skeleton animated variant="text" lines={4} /> : null;
  const distanceDisabled = !location.hasCoords;

  const onRadioChange = (e: ChangeEvent<HTMLElement & { value: string }>) => {
    onRadius(Number(e.currentTarget.value));
  };

  return (
    <div className="filter-panel">
      <h2 className="filter-panel__title title-medium">{copy.title}</h2>
      <sky-accordion>
        {located && (
          <sky-accordion-item header={copy.location.title} open>
            <div className="filter-panel__location">
              <p className="body-medium">{location.city ?? copy.location.notSet}</p>
              {textButton({ onClick: onChangeLocation }, copy.location.change)}
            </div>
          </sky-accordion-item>
        )}

        {explore && (
          <sky-accordion-item header={copy.explore.title} open>
            <ul className="checkbox-facet__list">
              {EXPLORE_CHOICES.map((choice) => (
                <li key={choice}>
                  <label className="filter-panel__radio">
                    {createElement('md-radio', {
                      name: 'explore',
                      value: choice,
                      checked: explore.kind === choice,
                      onChange: () => explore.onKind(choice),
                    })}
                    <span className="checkbox-facet__label body-medium">{copy.explore[choice]}</span>
                  </label>
                </li>
              ))}
            </ul>
          </sky-accordion-item>
        )}

        {located && (
          <sky-accordion-item header={copy.distance.title} open>
            <div className="filter-panel__distance">
              <ul className="checkbox-facet__list">
                <li>
                  <label className="filter-panel__radio">
                    {createElement('md-radio', {
                      name: 'radius',
                      value: '0',
                      checked: radiusKm === 0,
                      disabled: distanceDisabled,
                      onChange: onRadioChange,
                    })}
                    <span className="checkbox-facet__label body-medium">{copy.distance.any}</span>
                  </label>
                </li>
                {distance.map((bucket) => (
                  <li key={bucket.km}>
                    <label className="filter-panel__radio">
                      {createElement('md-radio', {
                        name: 'radius',
                        value: String(bucket.km),
                        checked: radiusKm === bucket.km,
                        disabled: distanceDisabled,
                        onChange: onRadioChange,
                      })}
                      <span className="checkbox-facet__label body-medium">
                        {copy.distance.within.replace('{km}', String(bucket.km))}
                      </span>
                      <span className="checkbox-facet__count label-small" aria-hidden="true">
                        {bucket.count}
                      </span>
                      <span className="sr-only">{countLabel(bucket.count)}</span>
                    </label>
                  </li>
                ))}
              </ul>
              {distanceDisabled && <p className="filter-panel__hint body-small">{copy.distance.needsLocation}</p>}
            </div>
          </sky-accordion-item>
        )}

        {kind === 'products' && onCategories && (
          <sky-accordion-item header={copy.category.title} open>
            {facetSkeleton ?? <CheckboxFacet
              options={(facets?.categories ?? []).map((c) => ({ value: c.id, label: c.name, count: c.count }))}
              selected={categoryIds}
              onChange={onCategories}
              searchLabel={copy.category.search}
              {...facetCopy}
            />}
          </sky-accordion-item>
        )}

        {explore && (
          <sky-accordion-item header={copy.category.title}>
            <ul className="checkbox-facet__list">
              {[{ slug: '', name: copy.category.all }, ...explore.categories].map((c) => (
                <li key={c.slug || 'all'}>
                  <label className="filter-panel__radio">
                    {createElement('md-radio', {
                      name: 'explore-category',
                      value: c.slug,
                      checked: (explore.categorySlug ?? '') === c.slug,
                      onChange: () => explore.onCategory(c.slug || undefined),
                    })}
                    <span className="checkbox-facet__label body-medium">{c.name}</span>
                  </label>
                </li>
              ))}
            </ul>
          </sky-accordion-item>
        )}

        {located && cityHref && (facets?.cities?.length ?? 0) > 0 && (
          <sky-accordion-item header={copy.cities.title}>
            <ul className="checkbox-facet__list filter-panel__cities">
              {(facets?.cities ?? []).map((c) => (
                <li key={c.slug}>
                  <a className="filter-panel__city-link body-medium" href={cityHref(c.city)} aria-current={c.slug === currentCitySlug ? 'true' : undefined}>
                    <span>{c.city}</span>
                    <span className="checkbox-facet__count label-small" aria-hidden="true">
                      {c.count}
                    </span>
                    <span className="sr-only">{countLabel(c.count)}</span>
                  </a>
                </li>
              ))}
            </ul>
          </sky-accordion-item>
        )}

        <sky-accordion-item header={copy.price.title} open>
          <PriceRangeField bounds={priceBounds} value={price} onChange={onPrice} copy={copy.price} />
        </sky-accordion-item>

        {hasTags && (
          <sky-accordion-item header={copy.tags.title} open>
            {facetSkeleton ?? <CheckboxFacet
              options={(facets?.tags ?? []).map((t) => ({ value: t.tag, label: tagLabels[t.tag], count: t.count }))}
              selected={tags}
              onChange={(values) => onTags(values as CatalogOfferTag[])}
              searchLabel={copy.tags.search}
              {...facetCopy}
            />}
          </sky-accordion-item>
        )}

        {hasMembers && (
          <sky-accordion-item header={copy.business.title} open>
            {facetSkeleton ?? <CheckboxFacet
              options={(facets?.vendors ?? []).map((v) => ({ value: v.id, label: v.name, count: v.count }))}
              selected={vendorIds}
              onChange={onVendors}
              searchLabel={copy.business.search}
              showMore={copy.showMore}
              showLess={copy.showLess}
              countLabel={countLabel}
            />}
          </sky-accordion-item>
        )}

        {hasBranches && (
          <sky-accordion-item header={copy.branches.title} open>
            {facetSkeleton ?? <CheckboxFacet
              options={(facets?.branches ?? []).map((b) => ({
                value: b.id,
                label: b.city ? `${b.name}, ${b.city}` : b.name,
                count: b.count,
              }))}
              selected={branchIds}
              onChange={onBranches}
              searchLabel={copy.branches.search}
              countLabel={countLabel}
              showMore={copy.showMore}
              showLess={copy.showLess}
            />}
          </sky-accordion-item>
        )}
      </sky-accordion>
      <div className="filter-panel__footer">{textButton({ onClick: onClearAll }, copy.clearAll)}</div>
    </div>
  );
}
