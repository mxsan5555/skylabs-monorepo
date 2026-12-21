import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { formatINR } from '../../../../utils/format';
import { Reports, ReportTable, withShare, type ReportColumn } from './reports';

vi.mock('@skylabs-monorepo/shared-auth/react', () => ({ useAuth: () => ({ token: 'test-token' }) }));

const api = vi.hoisted(() => {
  const ok = (data: unknown) => vi.fn().mockResolvedValue({ data });
  return {
    getOverallSummary: ok({ totalOrders: 11, totalRevenue: '22249', paidRevenue: '16291', pendingAmount: '0', cancelledOrders: 0, completedOrders: 1, totalProductsSold: 10, totalServicesBooked: 11 }),
    getVendorWiseReport: ok([]),
    getBranchWiseReport: ok([]),
    getMonthWiseReport: ok([]),
    getServiceVsProductReport: ok({ servicesSold: 11, productsSold: 10, serviceRevenue: '15159', productRevenue: '7090' }),
    getTopVendors: ok([]),
    getTopProducts: ok([]),
    getTopServices: ok([]),
    getPaymentMethodReport: ok([{ provider: 'RAZORPAY', orders: 11, revenue: '16291', successful: 10, pending: 1, failed: 0 }]),
  };
});
vi.mock('../../../../api/rbac/reports', () => api);

const vendorsApi = vi.hoisted(() => ({
  listVendors: vi.fn().mockResolvedValue({ data: [] }),
  listAllBranches: vi.fn().mockResolvedValue({ data: [] }),
}));
vi.mock('../../../../api/rbac/vendors', () => vendorsApi);

interface Row {
  name: string;
  revenue: string;
}
const COLUMNS: ReportColumn<Row>[] = [
  { key: 'name', label: 'Name', value: (r) => r.name },
  { key: 'revenue', label: 'Revenue', value: (r) => formatINR(Number(r.revenue)), sort: (r) => Number(r.revenue) },
];

/** `sky-data-table` is never upgraded in this module graph, so its attributes can be read directly. */
const table = () => {
  const el = document.querySelector('sky-data-table');
  if (!el) throw new Error('sky-data-table not found');
  return el as HTMLElement;
};
const shownRows = () => JSON.parse(table().getAttribute('rows') ?? '[]') as Record<string, string | number>[];
const paramsChange = (detail: { page: number; pageSize: number; sortKey: string; sortDir: 'asc' | 'desc' | '' }) =>
  fireEvent(table(), new CustomEvent('sky-dt-params-change', { detail: { ...detail, search: '', filter: '' } }));

beforeEach(() => vi.clearAllMocks());

describe('withShare', () => {
  it('turns revenue into a percentage of the largest revenue in the list', () => {
    expect(withShare([{ revenue: '12394' }, { revenue: '6197' }, { revenue: '0' }]).map((r) => r.share)).toEqual(['100%', '50%', '0%']);
  });

  it('never divides by zero on an all-zero list', () => {
    expect(withShare([{ revenue: '0' }])[0].share).toBe('0%');
  });
});

describe('ReportTable', () => {
  const rows: Row[] = [
    { name: 'A', revenue: '900' },
    { name: 'B', revenue: '12394' },
    { name: 'C', revenue: '2499' },
  ];

  it('shows the rows in the order given, with ₹ formatting, until a header is clicked', () => {
    render(<ReportTable caption="Test" columns={COLUMNS} rows={rows} />);
    expect(table().getAttribute('caption')).toBe('Test');
    expect(table().getAttribute('total')).toBe('3');
    expect(shownRows()).toEqual([
      { name: 'A', revenue: '₹900' },
      { name: 'B', revenue: '₹12,394' },
      { name: 'C', revenue: '₹2,499' },
    ]);
  });

  it('sorts ₹ columns by their number, not by their text (900 < 2,499 < 12,394)', async () => {
    render(<ReportTable caption="Test" columns={COLUMNS} rows={rows} />);
    paramsChange({ page: 1, pageSize: 10, sortKey: 'revenue', sortDir: 'desc' });
    await waitFor(() => expect(shownRows().map((r) => r.name)).toEqual(['B', 'C', 'A']));
    paramsChange({ page: 1, pageSize: 10, sortKey: 'revenue', sortDir: 'asc' });
    await waitFor(() => expect(shownRows().map((r) => r.name)).toEqual(['A', 'C', 'B']));
    paramsChange({ page: 1, pageSize: 10, sortKey: '', sortDir: '' });
    await waitFor(() => expect(shownRows().map((r) => r.name)).toEqual(['A', 'B', 'C']));
  });

  it('pages the rows and keeps the full count as the total', async () => {
    const many: Row[] = Array.from({ length: 12 }, (_, i) => ({ name: `Row ${i + 1}`, revenue: String(i) }));
    render(<ReportTable caption="Test" columns={COLUMNS} rows={many} />);
    expect(shownRows()).toHaveLength(10);
    expect(table().getAttribute('total')).toBe('12');
    paramsChange({ page: 2, pageSize: 10, sortKey: '', sortDir: '' });
    await waitFor(() => expect(shownRows().map((r) => r.name)).toEqual(['Row 11', 'Row 12']));
  });

  it('starts again from page 1 when new data arrives (filters applied)', async () => {
    const many: Row[] = Array.from({ length: 12 }, (_, i) => ({ name: `Row ${i + 1}`, revenue: String(i) }));
    const { rerender } = render(<ReportTable caption="Test" columns={COLUMNS} rows={many} />);
    paramsChange({ page: 2, pageSize: 10, sortKey: '', sortDir: '' });
    await waitFor(() => expect(table().getAttribute('page')).toBe('2'));
    rerender(<ReportTable caption="Test" columns={COLUMNS} rows={many.slice(0, 11)} />);
    await waitFor(() => expect(table().getAttribute('page')).toBe('1'));
  });
});

describe('Reports', () => {
  it('loads the overview: stat tiles and the Payment Methods table', async () => {
    render(<Reports />);
    await waitFor(() => expect(document.querySelector('sky-data-table')).not.toBeNull());
    expect(api.getPaymentMethodReport).toHaveBeenCalledWith('test-token', {});
    expect(screen.getByRole('heading', { name: 'Service vs Product' })).toBeTruthy();
    expect(shownRows()[0]).toEqual({ method: 'RAZORPAY', orders: 11, revenue: formatINR(16291), successful: 10, pending: 1, failed: 0 });
    expect(document.querySelectorAll('sky-tile-card')).toHaveLength(12);
  });
});
