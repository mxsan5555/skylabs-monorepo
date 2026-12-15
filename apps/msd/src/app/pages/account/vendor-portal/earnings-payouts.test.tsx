import { render, screen, waitFor, fireEvent, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { MyEarnings, MyEarningsStatementRow } from '../../../../api/rbac/settlements';
import { EarningsPayouts } from './earnings-payouts';
import { ApiRequestError } from '../../../../api/rbac/client';

/**
 * Feature: vendor "Earnings & Payouts" (`/account/vendor-payments`)
 * Scenario: four balance cards, a searchable and
 * paginated order-wise statement whose rows open their order, and the payout history table.
 * Data is the vendor-safe `GET /settlements/me/earnings`.
 *
 * Edge cases: empty statement / payouts, no payout destination, a 403 (permission not granted),
 * a generic failure, a hold that has already ended reading "Ready for payout".
 */

const LONG = { timeout: 5000 };

vi.mock('@skylabs-monorepo/shared-auth/react', () => ({ useAuth: () => ({ token: 'tok' }) }));

const getMyEarningsMock = vi.fn();
vi.mock('../../../../api/rbac/settlements', async () => {
  const actual = await vi.importActual<typeof import('../../../../api/rbac/settlements')>('../../../../api/rbac/settlements');
  return { ...actual, getMyEarnings: (...args: unknown[]) => getMyEarningsMock(...args) };
});

const navigateMock = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useNavigate: () => navigateMock };
});

function row(overrides: Partial<MyEarningsStatementRow> = {}): MyEarningsStatementRow {
  return {
    id: 'ent-1',
    voucherCode: 'MSD-DL-ABC123',
    itemName: 'Deep Tissue Massage',
    orderId: 'order-1',
    customerPaid: 1000,
    commission: 100,
    share: 900,
    settlementStatus: 'PENDING_FULFILMENT',
    holdUntil: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

function earnings(overrides: Partial<MyEarnings> = {}): MyEarnings {
  return {
    totals: { pending: 0, onHold: 0, eligible: 0, processing: 0, received: 0, totalShare: 0 },
    statement: [],
    payoutHistory: [],
    ...overrides,
  };
}

const resolveWith = (data: MyEarnings, total = data.statement.length) => getMyEarningsMock.mockResolvedValue({ data, meta: { total } });
const renderPage = () =>
  render(
    <MemoryRouter>
      <EarningsPayouts />
    </MemoryRouter>,
  );
const tables = () => Array.from(document.querySelectorAll('sky-data-table'));
const rowsOf = (table: Element) => JSON.parse(table.getAttribute('rows') ?? '[]') as Record<string, string>[];

beforeEach(() => {
  vi.clearAllMocks();
});

describe('EarningsPayouts — balance cards', () => {
  it('shows the four balance cards with their amounts, and what is processing on the Received card', async () => {
    resolveWith(earnings({ totals: { pending: 100, onHold: 200, eligible: 300, processing: 40, received: 500, totalShare: 1140 } }));
    renderPage();

    expect(await screen.findByText('Ready for Payout', {}, LONG)).toBeTruthy();
    const cards = Array.from(document.querySelectorAll('.vendor-payment-cards sky-card'));
    expect(cards.map((c) => c.querySelector('.vendor-card-label')?.textContent)).toEqual(['Service Pending', 'On Hold', 'Ready for Payout', 'Received']);
    expect(cards[2].querySelector('.vendor-card-amount')?.textContent).toContain('300');
    expect(cards[3].textContent).toContain('more is being processed');
    expect(screen.queryByRole('heading', { name: 'Totals' })).toBeNull(); // no separate totals panel
  });

  it('leaves the Received note plain when nothing is processing', async () => {
    resolveWith(earnings());
    renderPage();
    expect(await screen.findByText('Already paid to your bank account.', {}, LONG)).toBeTruthy();
    expect(screen.queryByText(/more is being processed/)).toBeNull();
  });
});

describe('EarningsPayouts — empty and error states', () => {
  it('shows "No vouchers yet." with no statement table, and "No payouts received yet."', async () => {
    resolveWith(earnings());
    renderPage();
    expect(await screen.findByText('No vouchers yet.', {}, LONG)).toBeTruthy();
    expect(screen.getByText('No payouts received yet.')).toBeTruthy();
    expect(tables()).toHaveLength(0);
  });

  it('shows the grant-request copy (never a raw error) on a 403', async () => {
    getMyEarningsMock.mockRejectedValue(new ApiRequestError('FORBIDDEN', 'Forbidden', 403));
    renderPage();
    expect(await screen.findByText(/doesn.t have access to earnings data yet/, {}, LONG)).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('shows an error for any other failure', async () => {
    getMyEarningsMock.mockRejectedValue(new Error('network down'));
    renderPage();
    expect(await screen.findByRole('alert', {}, LONG)).toBeTruthy();
  });
});

describe('EarningsPayouts — statement table', () => {
  it('maps each voucher to a row with the vendor-facing payout status; a finished hold reads Ready for payout', async () => {
    resolveWith(
      earnings({
        statement: [
          row(),
          row({ id: 'e2', settlementStatus: 'ON_HOLD', holdUntil: '2020-01-01T00:00:00.000Z' }),
          row({ id: 'e3', settlementStatus: 'ON_HOLD', holdUntil: '2999-01-01T00:00:00.000Z' }),
          row({ id: 'e4', settlementStatus: 'PAID' }),
        ],
      }),
    );
    renderPage();
    await waitFor(() => expect(tables()).toHaveLength(1), LONG);

    const rows = rowsOf(tables()[0]);
    expect(rows.map((r) => r['Payout Status'])).toEqual(['Awaiting service', 'Ready for payout', 'On hold', 'Paid to you']);
    expect(rows[0]).toMatchObject({ Purchase: 'Deep Tissue Massage' });
    expect(rows[0]['Voucher Detail']).toContain('MSD-DL-ABC123');
    expect(tables()[0].hasAttribute('searchable')).toBe(true);
    expect(JSON.parse(tables()[0].getAttribute('columns') ?? '[]').map((c: { key: string }) => c.key)).not.toContain('Action');
  });

  it('sends search and paging to the API', async () => {
    resolveWith(earnings({ statement: [row()] }), 25);
    renderPage();
    await waitFor(() => expect(tables()).toHaveLength(1), LONG);
    expect(getMyEarningsMock).toHaveBeenLastCalledWith('tok', { page: 1, pageSize: 10, search: undefined });

    fireEvent(tables()[0], new CustomEvent('sky-dt-params-change', { detail: { page: 2, pageSize: 10, search: 'thai', filter: '' } }));
    await waitFor(() => expect(getMyEarningsMock).toHaveBeenLastCalledWith('tok', { page: 2, pageSize: 10, search: 'thai' }), LONG);
  });

  it('opens the order (not the scan page) from the row action and remembers the way back', async () => {
    resolveWith(earnings({ statement: [row()] }));
    renderPage();
    await waitFor(() => expect(tables()).toHaveLength(1), LONG);

    fireEvent(tables()[0], new CustomEvent('sky-dt-row-action', { detail: { action: 'view-order', row: rowsOf(tables()[0])[0] } }));
    expect(navigateMock).toHaveBeenCalledWith('/account/vendor-orders/order-1', { state: { backTo: '/' } });
  });
});

describe('EarningsPayouts — payout history', () => {
  it('is a visible table with date, amount, vouchers, reference and a readable status', async () => {
    resolveWith(
      earnings({
        payoutHistory: [{ id: 'p1', amount: 780, status: 'PAID', reference: 'UTR123', date: '2026-02-01T00:00:00.000Z', itemCount: 2 }],
      }),
    );
    renderPage();
    await waitFor(() => expect(tables()).toHaveLength(1), LONG);

    expect(document.querySelector('details')).toBeNull();
    const history = tables().find((t) => t.getAttribute('caption') === 'Payout history') as Element;
    expect(rowsOf(history)[0]).toMatchObject({ Items: '2', Reference: 'UTR123', Status: 'Paid' });
  });
});

describe('EarningsPayouts — payout history sorting', () => {
  const PAYOUTS = [
    { id: 'p1', amount: 1000, status: 'PAID', reference: 'UTR-B', date: '2026-02-01T00:00:00.000Z', itemCount: 2 },
    { id: 'p2', amount: 250, status: 'PAID', reference: 'UTR-A', date: '2026-03-01T00:00:00.000Z', itemCount: 10 },
    { id: 'p3', amount: 9000, status: 'FAILED', reference: null, date: '2026-01-01T00:00:00.000Z', itemCount: 1 },
  ];
  const history = () => tables().find((t) => t.getAttribute('caption') === 'Payout history') as Element;
  const sortBy = (sortKey: string, sortDir: string) =>
    act(() => {
      history().dispatchEvent(new CustomEvent('sky-dt-params-change', { detail: { page: 1, pageSize: 3, sortKey, sortDir, search: '', filter: '' } }));
    });
  const references = () => rowsOf(history()).map((r) => r.Reference);

  it('marks every column sortable', async () => {
    resolveWith(earnings({ payoutHistory: PAYOUTS }));
    renderPage();
    await waitFor(() => expect(tables()).toHaveLength(1), LONG);
    const columns = JSON.parse(history().getAttribute('columns') ?? '[]') as { sortable?: boolean }[];
    expect(columns.every((c) => c.sortable)).toBe(true);
  });

  it('sorts by the real amount, date and voucher count, not the formatted text', async () => {
    resolveWith(earnings({ payoutHistory: PAYOUTS }));
    renderPage();
    await waitFor(() => expect(tables()).toHaveLength(1), LONG);

    sortBy('Amount', 'asc'); // text order would put 1000 before 250
    await waitFor(() => expect(references()).toEqual(['UTR-A', 'UTR-B', '—']));
    sortBy('Amount', 'desc');
    await waitFor(() => expect(references()).toEqual(['—', 'UTR-B', 'UTR-A']));
    sortBy('Date', 'asc');
    await waitFor(() => expect(references()).toEqual(['—', 'UTR-B', 'UTR-A']));
    sortBy('Items', 'desc'); // text order would put 2 after 10
    await waitFor(() => expect(references()).toEqual(['UTR-A', 'UTR-B', '—']));
  });
});
