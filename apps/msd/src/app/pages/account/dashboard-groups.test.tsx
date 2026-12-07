import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi } from 'vitest';
import type { DashboardStats } from '../../../api/rbac/dashboard';
import { DashboardGroups } from './dashboard-groups';

/**
 * Feature: dashboard cards. A vendor (owns a member business per `bootstrap.member`, no
 * `reports:view`) sees its own seven cards even though its role has no dashboard widgets and holds
 * no `vendors:custom` key; each links only when the matching `vendor-portal.*` view permission is
 * held. Staff keep the marketplace groups.
 */

let granted = new Set<string>();
let member: { id: string; status: 'ACTIVE' } | null = null;
vi.mock('@skylabs-monorepo/shared-auth/react', () => ({
  useAuth: () => ({
    bootstrap: { member },
    can: (menuKey: string, action = 'view') => granted.has(`${menuKey}:${action}`),
  }),
}));

const STATS: DashboardStats = {
  vendors: 0,
  customers: 7,
  branches: 2,
  categories: 0,
  subCategories: 0,
  products: 9,
  therapists: 4,
  deals: 5,
  orders: 12,
  revenue: '2500',
};

const renderGroups = () =>
  render(
    <MemoryRouter>
      <DashboardGroups stats={STATS} loading={false} widgetKeys={[]} />
    </MemoryRouter>,
  );

describe('DashboardGroups for a vendor', () => {
  it('shows the seven vendor cards with their own numbers', () => {
    member = { id: 'm1', status: 'ACTIVE' };
    granted = new Set(['dashboard:view']);
    renderGroups();
    for (const label of ['Total orders', 'Total revenue', 'Total deals', 'Total branches', 'Total customers', 'Total products', 'Total therapists']) {
      expect(screen.getByText(label)).toBeTruthy();
    }
    expect(screen.getByText('Total orders').closest('.dashboard-stat')?.textContent).toContain('12');
    expect(screen.getByText('Total revenue').closest('.dashboard-stat')?.textContent).toContain('2,500');
    expect(screen.queryByText('All vendors')).toBeNull();
  });

  it('links a card only when its vendor-portal view permission is held', () => {
    member = { id: 'm1', status: 'ACTIVE' };
    granted = new Set(['dashboard:view', 'vendor-portal.orders:view', 'vendor-portal.deals:view']);
    renderGroups();
    expect(screen.getByText('Total orders').closest('a')?.getAttribute('href')).toBe('/account/vendor-orders');
    expect(screen.getByText('Total deals').closest('a')?.getAttribute('href')).toBe('/account/vendor-deals');
    expect(screen.getByText('Total products').closest('a')).toBeNull();
  });
});

describe('DashboardGroups for staff', () => {
  it('keeps the marketplace groups when the user holds reports:view', () => {
    member = null;
    granted = new Set(['reports:view']);
    renderGroups();
    expect(screen.getByText('All vendors')).toBeTruthy();
    expect(screen.queryByText('Your business')).toBeNull();
  });

  it('shows no vendor cards to a user without a member business', () => {
    member = null;
    granted = new Set(['dashboard:view']);
    renderGroups();
    expect(screen.queryByText('Your business')).toBeNull();
  });
});
