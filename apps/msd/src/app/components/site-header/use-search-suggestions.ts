import { useEffect, useMemo, useRef, useState } from 'react';
import { debounce } from '@skylabs-monorepo/shared-utils';
import { categoryHref, dealHref } from '../../../catalog/catalog-shell';
import {
  listCatalogDeals,
  listCatalogProducts,
  listCatalogTherapists,
  type CatalogCategoryWithChildren,
  type CatalogDeal,
  type CatalogProduct,
  type CatalogTherapist,
} from '../../../api/catalog';
import type { Coordinates } from '../../../location/geo';
import { fillTemplate, formatINR } from '../../../utils/format';
import { resolveTherapistMedia } from '../../../utils/media';
import { productPath, therapistPath } from '../../seo/public-urls';
import { toDealCardDeal, toProductCardDeal } from '../../pages/home/home-data';
import {
  formatDistance,
  lowestPackagePrice,
} from '../therapist-card/therapist-card';
import { DEFAULT_RADIUS_KM } from '../listing/listing-params';
import content from '../../../content.json';

const t = content.header.searchSuggestions;
const noDealsCopy = content.category.noDeals;

/** One result row. Text rows (categories) use `label`/`sublabel` only; rich rows (services,
 *  therapists, products) add the image, place, distance and price, all already formatted. */
export interface SearchSuggestionItem {
  id: string;
  label: string;
  /** Text rows: the parent category. Rich rows: the member or brand. */
  sublabel?: string;
  href: string;
  /** Text rows for a category: its top-level slug, for the row icon. */
  categorySlug?: string;
  image?: string;
  imageAlt?: string;
  place?: string;
  distance?: string;
  price?: string;
  originalPrice?: string;
  discount?: string;
}

export type SearchSuggestionGroupKey =
  | 'browse'
  | 'categories'
  | 'deals'
  | 'therapists'
  | 'products';

export interface SearchSuggestionGroup {
  key: SearchSuggestionGroupKey;
  label: string;
  /** Explains the rows, e.g. that the visitor's city has no deals and these are from elsewhere. */
  note?: string;
  /** Rich rows with media and price (deals, therapists, products). */
  rich: boolean;
  items: SearchSuggestionItem[];
}

export interface SearchSuggestionsResult {
  groups: SearchSuggestionGroup[];
  loading: boolean;
  /** Sum of the API totals for services, therapists and products; null until known. */
  total: number | null;
}

export interface SearchLocation {
  /** The visitor's auto-resolved city — only used to name the place in the "No deals" note
   *  below, never to filter (that's `searchCity`'s job, or the radius with none set). */
  city: string | null;
  /** The search bar's own explicit city/area override (item F4), independent of the visitor's
   *  auto-resolved location: when set, deals/therapists are filtered by this city/state text,
   *  widened to every city (nearest first, under a note) if it has none, exactly as before D40.
   *  `null` (nothing explicitly picked) takes the D40 default instead: the visitor's point and
   *  `DEFAULT_RADIUS_KM`, with the same inline "No deals within {km} km" note `ListingBody` uses
   *  when nothing is within it. */
  searchCity: string | null;
  state: string | null;
  coords: Coordinates | null;
}

export const MIN_QUERY_LENGTH = 2;
const RESULTS_PER_GROUP = 4;
const TEXT_RESULTS = 5;
const DEBOUNCE_MS = 250;

const discountLabel = (percent?: number) =>
  percent
    ? fillTemplate(content.offerCard.discount, { percent: String(percent) })
    : undefined;

function dealItem(deal: CatalogDeal): SearchSuggestionItem {
  const card = toDealCardDeal(deal);
  return {
    id: deal.id,
    label: card.title,
    sublabel: card.providerName,
    href: dealHref(deal),
    image: card.image || undefined,
    imageAlt: '',
    place: deal.branch?.address ?? card.location,
    distance: card.distance != null ? formatDistance(card.distance) : undefined,
    price: formatINR(card.price),
    originalPrice: card.originalPrice
      ? formatINR(card.originalPrice)
      : undefined,
    discount: discountLabel(card.discount),
  };
}

function therapistItem(therapist: CatalogTherapist): SearchSuggestionItem {
  const price = lowestPackagePrice(therapist.packages);
  return {
    id: therapist.id,
    label: therapist.personName,
    sublabel: [therapist.therapistType, therapist.vendor?.businessName]
      .filter(Boolean)
      .join(' · '),
    href: therapistPath(therapist),
    image: resolveTherapistMedia(therapist).images[0],
    imageAlt: '',
    place: therapist.branch?.address ?? therapist.branch?.city ?? undefined,
    distance:
      therapist.distanceKm != null
        ? formatDistance(therapist.distanceKm)
        : undefined,
    price:
      price != null
        ? fillTemplate(t.from, { price: formatINR(price) })
        : undefined,
  };
}

function productItem(product: CatalogProduct): SearchSuggestionItem {
  const card = toProductCardDeal(product);
  return {
    id: product.id,
    label: card.title,
    sublabel: product.brand ?? card.providerName,
    href: productPath(product),
    image: card.image || undefined,
    imageAlt: '',
    price: formatINR(card.price),
    originalPrice: card.originalPrice
      ? formatINR(card.originalPrice)
      : undefined,
    discount: discountLabel(card.discount),
  };
}

/** Top-level categories, shown before the visitor types anything. */
function browseGroup(
  categories: CatalogCategoryWithChildren[],
): SearchSuggestionGroup[] {
  const items = categories
    .slice(0, TEXT_RESULTS + 1)
    .map((c) => ({ id: c.id, label: c.name, href: categoryHref(c.slug), categorySlug: c.slug }));
  return [{ key: 'browse', label: t.groups.browse, rich: false, items }];
}

/** Categories and subcategories whose name contains the query, matched client-side against the
 *  already-loaded catalog shell tree (no request). */
function categoryGroup(
  query: string,
  categories: CatalogCategoryWithChildren[],
): SearchSuggestionGroup[] {
  const q = query.toLowerCase();
  const items: SearchSuggestionItem[] = [];
  for (const category of categories) {
    if (category.name.toLowerCase().includes(q)) {
      items.push({
        id: category.id,
        label: category.name,
        href: categoryHref(category.slug),
        categorySlug: category.slug,
      });
    }
    for (const sub of category.children) {
      if (sub.name.toLowerCase().includes(q)) {
        items.push({
          id: sub.id,
          label: sub.name,
          sublabel: category.name,
          href: categoryHref(category.slug, sub.slug),
          categorySlug: category.slug,
        });
      }
    }
  }
  return [
    {
      key: 'categories',
      label: t.groups.categories,
      rich: false,
      items: items.slice(0, TEXT_RESULTS),
    },
  ];
}

/**
 * Header search results: Deals, Therapists and Products from the public `/catalog/*` endpoints,
 * plus categories matched client-side. Deals and therapists are location-bound (PLANNING §4
 * Location, D40): with an explicit `searchCity` override (item F4, independent of the visitor's
 * auto-resolved location) they're filtered by that city/state text, widened to every city
 * (nearest first when there are coordinates) under a note when it has none; with no override
 * they're bound to `DEFAULT_RADIUS_KM` of the visitor's point instead, with the same inline
 * "No deals within {km} km of {place}" note `ListingBody` shows when nothing is within it —
 * either way "Show all" then carries no count, since the shown rows no longer match the plain
 * count. Below `MIN_QUERY_LENGTH` it returns the top categories without any request. A change of
 * query or location re-runs the search; the fetch is debounced and a generation counter drops any
 * response that is no longer for the latest input.
 */
export function useSearchSuggestions(
  query: string,
  categories: CatalogCategoryWithChildren[],
  location: SearchLocation,
): SearchSuggestionsResult {
  const [groups, setGroups] = useState<SearchSuggestionGroup[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState<number | null>(null);
  const generation = useRef(0);
  const locationRef = useRef(location);
  locationRef.current = location;
  const { city, searchCity, state, coords } = location;
  const locationKey = `${city}|${searchCity}|${state}|${coords?.latitude},${coords?.longitude}`;

  const debouncedFetchRef = useRef(
    debounce((trimmed: string, gen: number) => {
      const { city, searchCity, state, coords } = locationRef.current;
      const near = { latitude: coords?.latitude, longitude: coords?.longitude };
      const hasCoords = coords != null;
      const dealsNearby = async (): Promise<{ data?: CatalogDeal[]; meta?: { total?: number }; note?: string }> => {
        const base = { search: trimmed, pageSize: RESULTS_PER_GROUP, ...near };
        if (searchCity) {
          const local = await listCatalogDeals({ ...base, city: searchCity, state: state ?? undefined });
          if ((local.data ?? []).length > 0) return local;
          const wider = await listCatalogDeals(base);
          return {
            data: wider.data,
            note: (wider.data ?? []).length > 0 ? fillTemplate(t.dealsElsewhere, { city: searchCity }) : undefined,
          };
        }
        const result = await listCatalogDeals({ ...base, radiusKm: hasCoords ? DEFAULT_RADIUS_KM : undefined });
        return {
          ...result,
          note:
            (result.data ?? []).length === 0 && hasCoords && city
              ? fillTemplate(noDealsCopy.withinRadius, { km: String(DEFAULT_RADIUS_KM), place: city })
              : undefined,
        };
      };
      Promise.allSettled([
        dealsNearby(),
        listCatalogTherapists({
          search: trimmed,
          pageSize: RESULTS_PER_GROUP,
          ...near,
          ...(searchCity
            ? { city: searchCity, state: state ?? undefined }
            : { radiusKm: hasCoords ? DEFAULT_RADIUS_KM : undefined }),
        }),
        listCatalogProducts({ search: trimmed, pageSize: RESULTS_PER_GROUP }),
      ]).then(([deals, therapists, products]) => {
        if (generation.current !== gen) return; // a newer query or location superseded this one
        const settled = [deals, therapists, products];
        const totals = settled.map((r) =>
          r.status === 'fulfilled' ? r.value.meta?.total : undefined,
        );
        const known = totals.filter((n): n is number => typeof n === 'number');
        const rows = <T>(
          r: PromiseSettledResult<{ data: T[] }>,
          map: (v: T) => SearchSuggestionItem,
        ) => (r.status === 'fulfilled' ? (r.value.data ?? []).map(map) : []);
        const dealItems = rows(deals, dealItem);
        const therapistItems = rows(therapists, therapistItem);
        const productItems = rows(products, productItem);
        const rawNote = deals.status === 'fulfilled' ? deals.value.note : undefined;
        // The D40 "no deals within the radius" note has no items of its own (unlike F4's
        // "elsewhere" note, which always carries its wider search's results) — without this
        // guard it would appear even when the query matches nothing anywhere, crowding out the
        // generic "no results" message below with a claim that's beside the point.
        const note = rawNote && dealItems.length === 0 && therapistItems.length === 0 && productItems.length === 0 ? undefined : rawNote;
        setGroups((prev) => [
          // The synchronous category match stays; the async groups follow it.
          ...prev.filter((g) => g.key === 'categories'),
          {
            key: 'deals',
            label: t.groups.deals,
            ...(note ? { note } : {}),
            rich: true,
            items: dealItems,
          },
          {
            key: 'therapists',
            label: t.groups.therapists,
            rich: true,
            items: therapistItems,
          },
          {
            key: 'products',
            label: t.groups.products,
            rich: true,
            items: productItems,
          },
        ]);
        // Deals shown under a note (another city, or a widened radius) are not in /explore's
        // count for this filter, so no number then.
        setTotal(
          !note && known.length > 0
            ? known.reduce((a, b) => a + b, 0)
            : null,
        );
        setLoading(false);
      });
    }, DEBOUNCE_MS),
  );

  useEffect(() => {
    const trimmed = query.trim();
    const gen = ++generation.current;
    setTotal(null);
    if (trimmed.length < MIN_QUERY_LENGTH) {
      setGroups(browseGroup(categories));
      setLoading(false);
      return;
    }
    setGroups(categoryGroup(trimmed, categories));
    setLoading(true);
    debouncedFetchRef.current(trimmed, gen);
  }, [query, categories, locationKey]);

  // Stable identity unless `groups` changed: SiteHeader resets its keyboard highlight on change.
  // A note survives with zero items (the D40 "No deals within {km} km" case has no rows to
  // widen into, unlike the F4 "elsewhere" case, which always has the wider fetch's rows).
  const nonEmptyGroups = useMemo(
    () => groups.filter((g) => g.items.length > 0 || g.note),
    [groups],
  );
  return { groups: nonEmptyGroups, loading, total };
}
