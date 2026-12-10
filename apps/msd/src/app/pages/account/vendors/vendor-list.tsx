import { useEffect, useMemo, useRef, type RefObject } from 'react';
import type { SkyDataTableFilterOption, SkyDataTableParamsDetail } from '@skylabs-monorepo/shared-ui';
import type { VendorStatus, Vendor } from '../../../../api/rbac/vendors';
import {
  DOCUMENTS_LABEL,
  DOCUMENTS_TONE,
  VENDOR_STATUS_LABEL,
  VENDOR_STATUS_TONE,
  REVIEW_FLAG_LABEL,
  documentsChipLabel,
  dueDateLabel,
} from './vendor-status';

export type VendorSortField = 'businessName' | 'status' | 'documentsDueAt';

export interface VendorTableParams {
  page: number;
  pageSize: number;
  search: string;
  /** Value of the table's Filter select; '' means All. See FILTER_OPTIONS. */
  filter: string;
  sort?: VendorSortField;
  dir: 'asc' | 'desc';
}

/** Table column key to the API sort field. Columns not listed here are not sortable. */
const SORT_FIELD_BY_COLUMN: Record<string, VendorSortField> = {
  'Business Name': 'businessName',
  Status: 'status',
  Due: 'documentsDueAt',
};

/** Lifecycle states staff can filter by. The default list hides Archived (deleted) members; this
 *  filter is where staff find them to restore (item 6). */
export const FILTERABLE_STATUSES = ['ACTIVE', 'INACTIVE', 'SUSPENDED', 'ARCHIVED'] as const satisfies readonly VendorStatus[];

/** Non-status filter values; members.tsx maps each one to its list query. */
export const DOCUMENTS_FILTER = 'documents';
export const REVIEW_FILTER = 'review';

/** The table's one Filter select, grouped by what it filters on. One choice at a time. */
export const FILTER_OPTIONS: SkyDataTableFilterOption[] = [
  ...FILTERABLE_STATUSES.map((value) => ({ group: 'Status', label: VENDOR_STATUS_LABEL[value], value })),
  { group: 'Documents', label: DOCUMENTS_LABEL.incomplete, value: DOCUMENTS_FILTER },
  { group: 'Review', label: REVIEW_FLAG_LABEL, value: REVIEW_FILTER },
];
const FILTER_OPTIONS_JSON = JSON.stringify(FILTER_OPTIONS);

interface VendorListProps {
  members: Vendor[];
  /** Called with the member id when a row's "Open" action is used. The parent navigates. */
  onSelect: (id: string) => void;
  total: number;
  page: number;
  pageSize: number;
  loading: boolean;
  onParamsChange: (params: VendorTableParams) => void;
}

/** Counts read "5 of 18" when only some items are live, "18" when all are or live is unknown. */
export function formatCount(live: number | undefined, total: number | undefined): string {
  const all = total ?? 0;
  if (live === undefined || live === all) return String(all);
  return `${live} of ${all}`;
}

/** Cell label to tone, built from the same label and tone tables the detail page uses. */
const STATUS_MAP = Object.fromEntries(
  (Object.keys(VENDOR_STATUS_LABEL) as VendorStatus[]).map((status) => [VENDOR_STATUS_LABEL[status], VENDOR_STATUS_TONE[status]]),
);
const DOCUMENTS_MAP = Object.fromEntries(
  (Object.keys(DOCUMENTS_LABEL) as (keyof typeof DOCUMENTS_LABEL)[]).map((state) => [DOCUMENTS_LABEL[state], DOCUMENTS_TONE[state]]),
);

const COLUMNS = JSON.stringify([
  { key: 'Business Name', label: 'Business', sortable: true },
  { key: 'Owner', label: 'Owner' },
  { key: 'Location', label: 'Address & landmark' },
  { key: 'Status', label: 'Status', type: 'status', statusStyle: 'tonal', statusMap: STATUS_MAP, sortable: true },
  { key: 'Documents', label: 'Documents', type: 'status', statusStyle: 'tonal', statusMap: DOCUMENTS_MAP },
  { key: 'Due', label: 'Due', sortable: true },
  { key: 'Branch Count', label: 'Branches' },
  { key: 'Deal Count', label: 'Deals' },
  { key: 'Therapist Count', label: 'Therapists' },
  { key: 'Product Count', label: 'Products' },
]);

const ACTIONS = JSON.stringify([
  { icon: 'map', label: 'Open in Google Maps', event: 'map' },
  { icon: 'chevron_right', label: 'Open vendor', event: 'select' },
]);

/** Address line, then "Near <landmark>" when one is saved; empty parts are skipped. */
export function locationLabel(vendor: Pick<Vendor, 'address' | 'city' | 'state' | 'landmark'>): string {
  const address = [vendor.address, vendor.city, vendor.state].filter(Boolean).join(', ');
  const landmark = vendor.landmark ? `Near ${vendor.landmark}` : '';
  return [address, landmark].filter(Boolean).join(' · ') || 'Address not added';
}

/** Google Maps link from the saved coordinates, or from the address when there are none. */
export function mapsUrl(vendor: Pick<Vendor, 'latitude' | 'longitude' | 'mapLocationUrl' | 'address' | 'city' | 'state'>): string | null {
  if (vendor.mapLocationUrl) return vendor.mapLocationUrl;
  if (vendor.latitude != null && vendor.longitude != null) {
    return `https://www.google.com/maps/search/?api=1&query=${vendor.latitude},${vendor.longitude}`;
  }
  return null;
}

/** Flat row for sky-data-table. 'Vendor ID' is not a column; the row action reads it. */
function toRow(member: Vendor): Record<string, string | number> {
  const live = member.liveCounts;
  const all = member._count;
  return {
    'Vendor ID': member.id,
    'Business Name': member.businessName || member.owner?.name || 'New vendor',
    Owner: member.owner?.name ?? 'Not assigned',
    Location: locationLabel(member),
    'Maps Link': mapsUrl(member) ?? '',
    Status: VENDOR_STATUS_LABEL[member.status] ?? member.status,
    Documents: documentsChipLabel(member.documentsSummary),
    Due: dueDateLabel(member.documentsSummary),
    'Branch Count': formatCount(live?.branches, all?.branches),
    'Deal Count': formatCount(live?.deals, all?.deals),
    'Therapist Count': formatCount(live?.therapists, all?.therapists),
    'Product Count': formatCount(live?.products, all?.products),
  };
}

/** Member list. Presenter only: paging, search and the fetch belong to the parent. */
export function VendorList({ members, onSelect, total, page, pageSize, loading, onParamsChange }: VendorListProps) {
  const tableRef = useRef<HTMLElement>(null);
  const rows = useMemo(() => JSON.stringify(members.map(toRow)), [members]);

  useEffect(() => {
    const el = tableRef.current;
    if (!el) return;
    const onParams = (e: Event) => {
      const detail = (e as CustomEvent<SkyDataTableParamsDetail>).detail;
      onParamsChange({
        page: detail.page,
        pageSize: detail.pageSize,
        search: detail.search,
        filter: detail.filter,
        sort: SORT_FIELD_BY_COLUMN[detail.sortKey],
        dir: detail.sortDir === 'desc' ? 'desc' : 'asc',
      });
    };
    const onRowAction = (e: Event) => {
      const detail = (e as CustomEvent<{ action: string; row: Record<string, unknown> }>).detail;
      if (detail.action === 'map') {
        const url = detail.row['Maps Link'];
        if (typeof url === 'string' && url) window.open(url, '_blank', 'noopener,noreferrer');
        return;
      }
      if (detail.action !== 'select') return;
      const id = detail.row['Vendor ID'];
      if (typeof id === 'string' && id) onSelect(id);
    };
    el.addEventListener('sky-dt-params-change', onParams);
    el.addEventListener('sky-dt-row-action', onRowAction);
    return () => {
      el.removeEventListener('sky-dt-params-change', onParams);
      el.removeEventListener('sky-dt-row-action', onRowAction);
    };
  }, [onParamsChange, onSelect]);

  return (
    <sky-data-table
      ref={tableRef as RefObject<HTMLElement>}
      caption={`Vendors (${total})`}
      columns={COLUMNS}
      rows={rows}
      total={total}
      page={page}
      page-size={pageSize}
      loading={loading}
      searchable
      search-placeholder="Search vendors…"
      filter-label="Filter"
      filter-options={FILTER_OPTIONS_JSON}
      actions={ACTIONS}
    />
  );
}

export default VendorList;
