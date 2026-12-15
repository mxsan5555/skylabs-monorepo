import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { useNavigate } from 'react-router-dom';
import { FilledButton, Icon } from '@skylabs-monorepo/shared-ui/react';
import type { SkyDataTableParamsDetail } from '@skylabs-monorepo/shared-ui';
import { useAuth } from '@skylabs-monorepo/shared-auth/react';
import { dealApi, listMyBranches, type Branch, type Deal } from '../../../../api/rbac/vendors';
import { ApiRequestError } from '../../../../api/rbac/client';
import { showSnackbar } from '../../../../snackbar/snackbar';
import { fromPriceLabel } from './deal-format';

const DEAL_COLUMNS = JSON.stringify([
  { key: 'Deal', label: 'Deal', sortable: true },
  { key: 'Branch', label: 'Branch', sortable: true },
  { key: 'Packages', label: 'Packages', sortable: true },
  { key: 'Price', label: 'Price' },
  {
    key: 'Status',
    label: 'Status',
    sortable: true,
    type: 'status',
    statusMap: { ACTIVE: 'success', DRAFT: 'warning', INACTIVE: 'error', EXPIRED: 'error' },
  },
]);

const DEAL_FILTERS = JSON.stringify([
  { label: 'All statuses', value: '' },
  { label: 'Active', value: 'ACTIVE' },
  { label: 'Draft', value: 'DRAFT' },
  { label: 'Inactive', value: 'INACTIVE' },
  { label: 'Expired', value: 'EXPIRED' },
]);

const DEAL_ACTIONS = JSON.stringify([
  { icon: 'edit', label: 'Edit', event: 'edit' },
  { icon: 'toggle_on', label: 'Go live / Pause', event: 'toggle-status' },
]);

function toRow(d: Deal): Record<string, string | number> {
  const active = (d.packages ?? []).filter((p) => p.isActive).length;
  return {
    Deal: d.title,
    Branch: [d.branch?.name, d.branch?.city].filter(Boolean).join(', ') || '—',
    Packages: `${active} active`,
    Price: fromPriceLabel(d),
    Status: d.status,
  };
}

interface TableParams {
  page: number;
  pageSize: number;
  search: string;
  filter: string;
  sortKey: string;
  sortDir: 'asc' | 'desc' | '';
}

/** Search matches the deal title, branch (name and city) and category, case-insensitively. */
function matchesSearch(deal: Deal, search: string): boolean {
  const needle = search.trim().toLowerCase();
  if (!needle) return true;
  return [deal.title, deal.branch?.name, deal.branch?.city, deal.category?.name].some((field) => field?.toLowerCase().includes(needle));
}

/**
 * The member's own Deals page: every deal across their branches (`GET /vendors/me/deals`). Add
 * and Edit open the shared deal form (`/account/vendor-deals/new`, `/:dealId`, PLANNING §2.7);
 * with no branch yet it asks for one first.
 */
export function VendorDeals() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const api = useMemo(() => dealApi(token, { kind: 'member' }), [token]);
  const [branches, setBranches] = useState<Branch[] | null>(null);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [params, setParams] = useState<TableParams>({ page: 1, pageSize: 20, search: '', filter: '', sortKey: '', sortDir: '' });
  const tableRef = useRef<HTMLElement>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [mine, myBranches] = await Promise.all([api.listAll(), listMyBranches(token)]);
      setDeals(mine.data);
      setBranches(myBranches.data);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Could not load your deals.');
    } finally {
      setLoading(false);
    }
  }, [api, token]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleStatus = async (deal: Deal) => {
    setError('');
    try {
      const next = deal.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
      const { data } = await api.setStatus(deal.branchId, deal.id, next);
      setDeals((prev) => prev.map((d) => (d.id === data.id ? data : d)));
      showSnackbar(next === 'ACTIVE' ? 'The deal is live.' : 'The deal is paused.');
    } catch (err) {
      // DEAL_NOT_READY lists what is missing (an image, an active package).
      setError(err instanceof ApiRequestError ? err.message : 'Could not change the status.');
    }
  };

  // Same pattern as the showcase: filter, sort the whole list, then slice the page.
  const filtered = useMemo(() => {
    const data = deals.filter((d) => matchesSearch(d, params.search) && (!params.filter || d.status === params.filter));
    if (!params.sortKey) return data;
    const withRows = data.map((deal) => ({ deal, row: toRow(deal) }));
    withRows.sort((a, b) => {
      const cmp = String(a.row[params.sortKey]).localeCompare(String(b.row[params.sortKey]), undefined, { numeric: true });
      return params.sortDir === 'desc' ? -cmp : cmp;
    });
    return withRows.map((entry) => entry.deal);
  }, [deals, params.search, params.filter, params.sortKey, params.sortDir]);
  const pageRows = useMemo(
    () => filtered.slice((params.page - 1) * params.pageSize, params.page * params.pageSize),
    [filtered, params.page, params.pageSize],
  );
  const rows = useMemo(() => JSON.stringify(pageRows.map(toRow)), [pageRows]);

  useEffect(() => {
    const el = tableRef.current;
    if (!el) return;
    const onParamsChange = (e: Event) => {
      const detail = (e as CustomEvent<SkyDataTableParamsDetail>).detail;
      setParams({ page: detail.page, pageSize: detail.pageSize, search: detail.search, filter: detail.filter, sortKey: detail.sortKey, sortDir: detail.sortDir });
    };
    const onRowAction = (e: Event) => {
      const detail = (e as CustomEvent<{ action: string; rowIndex: number }>).detail;
      const deal = pageRows[detail.rowIndex];
      if (!deal) return;
      if (detail.action === 'edit') navigate(`/account/vendor-deals/${deal.id}`);
      else if (detail.action === 'toggle-status') toggleStatus(deal);
    };
    el.addEventListener('sky-dt-params-change', onParamsChange);
    el.addEventListener('sky-dt-row-action', onRowAction);
    return () => {
      el.removeEventListener('sky-dt-params-change', onParamsChange);
      el.removeEventListener('sky-dt-row-action', onRowAction);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- toggleStatus is recreated each render
  }, [pageRows, navigate]);

  const noBranch = branches !== null && branches.length === 0;

  return (
    <div className="admin-page admin-page--wide">
      <title>Deals · MSD</title>
      <header className="page-head">
        <div>
          <h1>Deals</h1>
          <p>Every deal across your branches. A new deal starts as a draft; add images and go live from the deal.</p>
        </div>
        {!noBranch && (
          <div className="page-head__actions">
            <FilledButton onClick={() => navigate('/account/vendor-deals/new')}>
              <Icon slot="icon" aria-hidden="true">add</Icon>
              Add deal
            </FilledButton>
          </div>
        )}
      </header>

      {error && <p className="error-state" role="alert">{error}</p>}

      {!loading && noBranch ? (
        <div>
          <p className="empty-state">Add a branch first: pick its state and city, then add deals to it.</p>
          <FilledButton onClick={() => navigate('/account/vendor-branches-deals')}>
            <Icon slot="icon" aria-hidden="true">add_business</Icon>
            Add a branch
          </FilledButton>
        </div>
      ) : (
        <sky-data-table no-skeleton
          ref={tableRef as RefObject<HTMLElement>}
          caption="Deals"
          columns={DEAL_COLUMNS}
          rows={rows}
          total={filtered.length}
          page={params.page}
          page-size={params.pageSize}
          loading={loading}
          searchable
          search-placeholder="Search by deal, branch or category…"
          selectable
          filter-label="Status"
          filter-options={DEAL_FILTERS}
          actions={DEAL_ACTIONS}
        />
      )}
    </div>
  );
}

export default VendorDeals;
