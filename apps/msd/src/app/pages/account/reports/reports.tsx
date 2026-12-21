import { useCallback, useEffect, useId, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import type { SkyDataTableParamsDetail } from '@skylabs-monorepo/shared-ui';
import { Tabs, PrimaryTab, OutlinedSelect, OutlinedTextField, SelectOption, FilledButton, OutlinedButton } from '@skylabs-monorepo/shared-ui/react';
import { useAuth } from '@skylabs-monorepo/shared-auth/react';
import {
  getOverallSummary,
  getVendorWiseReport,
  getBranchWiseReport,
  getMonthWiseReport,
  getServiceVsProductReport,
  getTopVendors,
  getTopProducts,
  getTopServices,
  getPaymentMethodReport,
  type ReportFilters,
  type OverallSummary,
  type VendorReportRow,
  type BranchReportRow,
  type MonthReportRow,
  type ServiceVsProductReport,
  type TopItemRow,
  type PaymentMethodRow,
} from '../../../../api/rbac/reports';
import { listVendors, listAllBranches, type Vendor, type Branch } from '../../../../api/rbac/vendors';
import { ApiRequestError } from '../../../../api/rbac/client';
import { formatINR } from '../../../../utils/format';
import { CardGrid } from '../../../components/card-grid/card-grid';

type ReportTab = 'overview' | 'vendors' | 'branches' | 'monthly' | 'top-items';

const TAB_DEFS: { key: ReportTab; label: string }[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'vendors', label: 'Vendors' },
  { key: 'branches', label: 'Branches' },
  { key: 'monthly', label: 'Monthly' },
  { key: 'top-items', label: 'Top Items' },
];

const ORDER_STATUSES = ['PENDING_PAYMENT', 'CONFIRMED', 'COMPLETED', 'CANCELLED'] as const;
const PAYMENT_STATUSES = ['CREATED', 'PAID', 'FAILED', 'CANCELLED'] as const;

interface AllReportData {
  summary: OverallSummary;
  vendorWise: VendorReportRow[];
  branchWise: BranchReportRow[];
  monthWise: MonthReportRow[];
  serviceVsProduct: ServiceVsProductReport;
  topVendors: VendorReportRow[];
  topProducts: TopItemRow[];
  topServices: TopItemRow[];
  paymentMethods: PaymentMethodRow[];
}

/** One column of a report table: `value` is the text shown, `sort` the raw value to sort by when
 *  that differs (₹ figures sort as numbers, never as text). */
export interface ReportColumn<T> {
  key: string;
  label: string;
  value: (row: T) => string | number;
  sort?: (row: T) => string | number;
}

interface TableState {
  page: number;
  pageSize: number;
  sortKey: string;
  sortDir: 'asc' | 'desc' | '';
}

/** Revenue as a share of the largest revenue in the same list (what the old bar showed). */
export function withShare<T extends { revenue: string | number }>(rows: T[]): (T & { share: string })[] {
  const max = Math.max(...rows.map((r) => Number(r.revenue)), 1);
  return rows.map((r) => ({ ...r, share: `${Math.round((Number(r.revenue) / max) * 100)}%` }));
}

const money = (v: string | number) => formatINR(Number(v));

/**
 * `sky-data-table` for an already-loaded report. The table only emits `sky-dt-params-change` for
 * sort / page / page-size, so this sorts and slices the rows itself (the lists are small and
 * unfiltered by the table). Order stays as the API returned it until a header is clicked.
 */
export function ReportTable<T>({ caption, columns, rows }: { caption: string; columns: ReportColumn<T>[]; rows: T[] }) {
  const tableRef = useRef<HTMLElement>(null);
  const [state, setState] = useState<TableState>({ page: 1, pageSize: 10, sortKey: '', sortDir: '' });

  // New data (filters applied) starts again from the first page.
  useEffect(() => {
    setState((s) => ({ ...s, page: 1 }));
  }, [rows]);

  useEffect(() => {
    const el = tableRef.current;
    if (!el) return;
    const onParams = (e: Event) => {
      const d = (e as CustomEvent<SkyDataTableParamsDetail>).detail;
      setState({ page: d.page, pageSize: d.pageSize, sortKey: d.sortKey, sortDir: d.sortDir });
    };
    el.addEventListener('sky-dt-params-change', onParams);
    return () => el.removeEventListener('sky-dt-params-change', onParams);
  }, []);

  const columnsJson = useMemo(() => JSON.stringify(columns.map(({ key, label }) => ({ key, label, sortable: true }))), [columns]);

  const sorted = useMemo(() => {
    const col = columns.find((c) => c.key === state.sortKey);
    if (!col || !state.sortDir) return rows;
    const get = col.sort ?? col.value;
    const dir = state.sortDir === 'asc' ? 1 : -1;
    return [...rows].sort((x, y) => {
      const a = get(x);
      const b = get(y);
      return (typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b))) * dir;
    });
  }, [rows, columns, state.sortKey, state.sortDir]);

  const rowsJson = useMemo(() => {
    const start = (state.page - 1) * state.pageSize;
    return JSON.stringify(
      sorted.slice(start, start + state.pageSize).map((row) => Object.fromEntries(columns.map((c) => [c.key, c.value(row)]))),
    );
  }, [sorted, columns, state.page, state.pageSize]);

  return (
    <sky-data-table
      no-skeleton
      exportable
      ref={tableRef as RefObject<HTMLElement>}
      caption={caption}
      columns={columnsJson}
      rows={rowsJson}
      total={rows.length}
      page={state.page}
      page-size={state.pageSize}
    />
  );
}

const PAYMENT_COLUMNS: ReportColumn<PaymentMethodRow>[] = [
  { key: 'method', label: 'Method', value: (r) => r.provider },
  { key: 'orders', label: 'Orders', value: (r) => r.orders },
  { key: 'revenue', label: 'Revenue', value: (r) => money(r.revenue), sort: (r) => Number(r.revenue) },
  { key: 'successful', label: 'Successful', value: (r) => r.successful },
  { key: 'pending', label: 'Pending', value: (r) => r.pending },
  { key: 'failed', label: 'Failed', value: (r) => r.failed },
];

const VENDOR_COLUMNS: ReportColumn<VendorReportRow>[] = [
  { key: 'vendor', label: 'Vendor', value: (r) => r.vendorName },
  { key: 'orders', label: 'Orders', value: (r) => r.orders },
  { key: 'revenue', label: 'Revenue', value: (r) => money(r.revenue), sort: (r) => Number(r.revenue) },
  { key: 'paid', label: 'Paid', value: (r) => money(r.paid), sort: (r) => Number(r.paid) },
  { key: 'pending', label: 'Pending', value: (r) => money(r.pending), sort: (r) => Number(r.pending) },
  { key: 'cancelled', label: 'Cancelled', value: (r) => r.cancelled },
];

const TOP_VENDOR_COLUMNS: ReportColumn<VendorReportRow & { share: string }>[] = [
  { key: 'vendor', label: 'Vendor', value: (r) => r.vendorName },
  { key: 'orders', label: 'Orders', value: (r) => r.orders },
  { key: 'revenue', label: 'Revenue', value: (r) => money(r.revenue), sort: (r) => Number(r.revenue) },
  { key: 'share', label: 'Share', value: (r) => r.share, sort: (r) => Number(r.revenue) },
];

const BRANCH_COLUMNS: ReportColumn<BranchReportRow>[] = [
  { key: 'vendor', label: 'Vendor', value: (r) => r.vendorName },
  { key: 'branch', label: 'Branch', value: (r) => r.branchName },
  { key: 'orders', label: 'Orders', value: (r) => r.orders },
  { key: 'revenue', label: 'Revenue', value: (r) => money(r.revenue), sort: (r) => Number(r.revenue) },
  { key: 'services', label: 'Services', value: (r) => r.services },
  { key: 'products', label: 'Products', value: (r) => r.products },
];

const MONTH_COLUMNS: ReportColumn<MonthReportRow & { share: string }>[] = [
  { key: 'month', label: 'Month', value: (r) => r.month },
  { key: 'orders', label: 'Orders', value: (r) => r.orders },
  { key: 'revenue', label: 'Revenue', value: (r) => money(r.revenue), sort: (r) => Number(r.revenue) },
  { key: 'share', label: 'Share', value: (r) => r.share, sort: (r) => Number(r.revenue) },
  { key: 'services', label: 'Services', value: (r) => r.services },
  { key: 'products', label: 'Products', value: (r) => r.products },
];

const TOP_PRODUCT_COLUMNS: ReportColumn<TopItemRow>[] = [
  { key: 'product', label: 'Product', value: (r) => r.itemName },
  { key: 'vendor', label: 'Vendor', value: (r) => r.vendorName },
  { key: 'quantity', label: 'Quantity Sold', value: (r) => r.quantitySold },
  { key: 'revenue', label: 'Revenue', value: (r) => money(r.revenue), sort: (r) => Number(r.revenue) },
];

const TOP_SERVICE_COLUMNS: ReportColumn<TopItemRow>[] = [
  { key: 'service', label: 'Deal / Service', value: (r) => r.itemName },
  { key: 'vendor', label: 'Vendor', value: (r) => r.vendorName },
  { key: 'orders', label: 'Orders', value: (r) => r.quantitySold },
  { key: 'revenue', label: 'Revenue', value: (r) => money(r.revenue), sort: (r) => Number(r.revenue) },
];

/**
 * Superadmin Reports dashboard — replaces the old `AdminPage title="Reports" subtitle="Module
 * coming soon."` stub. Every figure comes from `apps/msd-api`'s new `reports.routes.ts` (real
 * DB aggregation, see that file's own doc comment) — nothing is computed client-side from a full
 * order list. Filters (date range, vendor, branch, order/payment status) apply to every report
 * section at once; reuses the same `Tabs`/`PrimaryTab` pattern already established for
 * `vendor-profile-tabs.tsx` and the Vendor detail page; the figures are `sky-tile-card`s and every
 * list is a `sky-data-table` (`ReportTable`), like the rest of the admin — no new design system.
 */
export function Reports() {
  const { token } = useAuth();
  const [activeTab, setActiveTab] = useState<ReportTab>('overview');

  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);

  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [vendorId, setVendorId] = useState('');
  const [branchId, setBranchId] = useState('');
  const [orderStatus, setOrderStatus] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [appliedFilters, setAppliedFilters] = useState<ReportFilters>({});

  const [data, setData] = useState<AllReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    // Filter options only: on failure the filters stay empty and the reports still load.
    listVendors(token, { pageSize: 100 }).then(({ data }) => setVendors(data)).catch(() => setVendors([]));
    listAllBranches(token, { pageSize: 100 }).then(({ data }) => setBranches(data)).catch(() => setBranches([]));
  }, [token]);

  const load = useCallback((filters: ReportFilters) => {
    setLoading(true);
    setError('');
    Promise.all([
      getOverallSummary(token, filters),
      getVendorWiseReport(token, filters),
      getBranchWiseReport(token, filters),
      getMonthWiseReport(token, filters),
      getServiceVsProductReport(token, filters),
      getTopVendors(token, { ...filters, limit: 10 }),
      getTopProducts(token, { ...filters, limit: 10 }),
      getTopServices(token, { ...filters, limit: 10 }),
      getPaymentMethodReport(token, filters),
    ])
      .then(([summary, vendorWise, branchWise, monthWise, serviceVsProduct, topVendors, topProducts, topServices, paymentMethods]) => {
        setData({
          summary: summary.data,
          vendorWise: vendorWise.data,
          branchWise: branchWise.data,
          monthWise: monthWise.data,
          serviceVsProduct: serviceVsProduct.data,
          topVendors: topVendors.data,
          topProducts: topProducts.data,
          topServices: topServices.data,
          paymentMethods: paymentMethods.data,
        });
      })
      .catch((err) => setError(err instanceof ApiRequestError ? err.message : 'Could not load reports.'))
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => {
    load(appliedFilters);
  }, [load, appliedFilters]);

  const applyFilters = () => {
    setAppliedFilters({
      dateFrom: dateFrom || undefined,
      dateTo: dateTo || undefined,
      vendorId: vendorId || undefined,
      branchId: branchId || undefined,
      orderStatus: (orderStatus || undefined) as ReportFilters['orderStatus'],
      paymentStatus: (paymentStatus || undefined) as ReportFilters['paymentStatus'],
    });
  };

  const clearFilters = () => {
    setDateFrom('');
    setDateTo('');
    setVendorId('');
    setBranchId('');
    setOrderStatus('');
    setPaymentStatus('');
    setAppliedFilters({});
  };

  return (
    <div className="admin-page admin-page--wide">
      <title>Reports · MSD</title>
      <header className="page-head">
        <div>
          <h1>Reports</h1>
          <p>Real-time revenue, orders, and performance across the marketplace.</p>
        </div>
      </header>

      <div className="panel">
        <h2>Filters</h2>
        <div className="form-grid">
          <OutlinedTextField label="From" type="date" value={dateFrom} onInput={(e: Event) => setDateFrom((e.target as HTMLInputElement).value)} />
          <OutlinedTextField label="To" type="date" value={dateTo} onInput={(e: Event) => setDateTo((e.target as HTMLInputElement).value)} />
          <OutlinedSelect label="Vendor" value={vendorId} onChange={(e: Event) => setVendorId((e.target as HTMLSelectElement).value)}>
            <SelectOption value=""><div slot="headline">All vendors</div></SelectOption>
            {vendors.map((v) => (
              <SelectOption key={v.id} value={v.id}><div slot="headline">{v.businessName ?? v.id}</div></SelectOption>
            ))}
          </OutlinedSelect>
          <OutlinedSelect label="Branch" value={branchId} onChange={(e: Event) => setBranchId((e.target as HTMLSelectElement).value)}>
            <SelectOption value=""><div slot="headline">All branches</div></SelectOption>
            {branches.map((b) => (
              <SelectOption key={b.id} value={b.id}><div slot="headline">{b.name}</div></SelectOption>
            ))}
          </OutlinedSelect>
          <OutlinedSelect label="Order Status" value={orderStatus} onChange={(e: Event) => setOrderStatus((e.target as HTMLSelectElement).value)}>
            <SelectOption value=""><div slot="headline">All statuses</div></SelectOption>
            {ORDER_STATUSES.map((s) => (
              <SelectOption key={s} value={s}><div slot="headline">{s}</div></SelectOption>
            ))}
          </OutlinedSelect>
          <OutlinedSelect label="Payment Status" value={paymentStatus} onChange={(e: Event) => setPaymentStatus((e.target as HTMLSelectElement).value)}>
            <SelectOption value=""><div slot="headline">All statuses</div></SelectOption>
            {PAYMENT_STATUSES.map((s) => (
              <SelectOption key={s} value={s}><div slot="headline">{s}</div></SelectOption>
            ))}
          </OutlinedSelect>
          <div className="form-actions">
            <FilledButton onClick={applyFilters}>Apply Filters</FilledButton>
            <OutlinedButton onClick={clearFilters}>Clear</OutlinedButton>
          </div>
        </div>
      </div>

      {error && <p className="error-state" role="alert">{error}</p>}

      <div className="admin-tabs-wrap">
        <Tabs
          className="admin-tabs"
          onChange={(e) => setActiveTab(TAB_DEFS[(e.target as unknown as { activeTabIndex: number }).activeTabIndex].key)}
        >
          {TAB_DEFS.map((tab) => (
            <PrimaryTab key={tab.key} active={activeTab === tab.key}>{tab.label}</PrimaryTab>
          ))}
        </Tabs>
      </div>

      {loading ? (
        <p className="loading-state">Loading reports…</p>
      ) : !data ? (
        <p className="empty-state">No data yet.</p>
      ) : (
        <div className="admin-tab-panel">
          {activeTab === 'overview' && <OverviewSection data={data} />}
          {activeTab === 'vendors' && <VendorsSection data={data} />}
          {activeTab === 'branches' && <BranchesSection data={data} />}
          {activeTab === 'monthly' && <MonthlySection data={data} />}
          {activeTab === 'top-items' && <TopItemsSection data={data} />}
        </div>
      )}
    </div>
  );
}

/** One report: a titled panel holding its table (or its empty message). `plain` skips the table
 *  scroll wrapper for non-table content such as stat tiles. */
function ReportPanel({ title, children }: { title: string; children: ReactNode }) {
  const id = useId();
  return (
    <section className="panel" aria-labelledby={id}>
      <h2 id={id}>{title}</h2>
      {children}
    </section>
  );
}

const tile = (icon: string, headline: string, text: string) => (
  <sky-tile-card color="surface-high" icon={icon} icon-style="surface" headline={headline} text={text} />
);

function OverviewSection({ data }: { data: AllReportData }) {
  const { summary, serviceVsProduct, paymentMethods } = data;
  return (
    <div className="reports-tab">
      <CardGrid layout="compact">
        {tile('receipt_long', summary.totalOrders.toLocaleString('en-IN'), 'Total Orders')}
        {tile('payments', money(summary.totalRevenue), 'Total Revenue')}
        {tile('task_alt', money(summary.paidRevenue), 'Paid Revenue')}
        {tile('pending_actions', money(summary.pendingAmount), 'Pending Amount')}
        {tile('check_circle', summary.completedOrders.toLocaleString('en-IN'), 'Completed Orders')}
        {tile('cancel', summary.cancelledOrders.toLocaleString('en-IN'), 'Cancelled Orders')}
        {tile('inventory_2', summary.totalProductsSold.toLocaleString('en-IN'), 'Products Sold')}
        {tile('spa', summary.totalServicesBooked.toLocaleString('en-IN'), 'Services Booked')}
      </CardGrid>

      <ReportPanel title="Service vs Product">
        <CardGrid layout="compact">
          {tile('spa', serviceVsProduct.servicesSold.toLocaleString('en-IN'), 'Services Sold')}
          {tile('payments', money(serviceVsProduct.serviceRevenue), 'Service Revenue')}
          {tile('inventory_2', serviceVsProduct.productsSold.toLocaleString('en-IN'), 'Products Sold')}
          {tile('payments', money(serviceVsProduct.productRevenue), 'Product Revenue')}
        </CardGrid>
      </ReportPanel>

      <ReportTable caption="Payment Methods" columns={PAYMENT_COLUMNS} rows={paymentMethods} />
    </div>
  );
}

function VendorsSection({ data }: { data: AllReportData }) {
  const topVendors = useMemo(() => withShare(data.topVendors), [data.topVendors]);
  return (
    <div className="reports-tab">
      <ReportTable caption="Vendor-wise Revenue" columns={VENDOR_COLUMNS} rows={data.vendorWise} />
      <ReportTable caption="Top Vendors by Revenue" columns={TOP_VENDOR_COLUMNS} rows={topVendors} />
    </div>
  );
}

function BranchesSection({ data }: { data: AllReportData }) {
  return (
    <div className="reports-tab">
      <ReportTable caption="Branch-wise Report" columns={BRANCH_COLUMNS} rows={data.branchWise} />
    </div>
  );
}

function MonthlySection({ data }: { data: AllReportData }) {
  const months = useMemo(() => withShare(data.monthWise), [data.monthWise]);
  return (
    <div className="reports-tab">
      <ReportTable caption="Month-wise Report" columns={MONTH_COLUMNS} rows={months} />
    </div>
  );
}

function TopItemsSection({ data }: { data: AllReportData }) {
  return (
    <div className="reports-tab">
      <ReportTable caption="Top Products" columns={TOP_PRODUCT_COLUMNS} rows={data.topProducts} />
      <ReportTable caption="Top Services / Deals" columns={TOP_SERVICE_COLUMNS} rows={data.topServices} />
    </div>
  );
}

export default Reports;
