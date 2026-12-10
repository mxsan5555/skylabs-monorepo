import { Suspense } from 'react';
import { Navigate, NavLink, Outlet, useLocation } from 'react-router-dom';
import { RouteFallback } from '../../components/loading-skeleton/page-skeletons';
import { Divider, Icon } from '@skylabs-monorepo/shared-ui/react';
import { useAuth } from '@skylabs-monorepo/shared-auth/react';
import { AccountProvider } from '../../../account/account-context';
import {
  isCustomerAccountUser,
  isDualRoleUser,
  setExperienceMode,
} from '../../../auth/role-routing';
import './my-account.css';
import { showSnackbar } from '../../../snackbar/snackbar';
import { Breadcrumb } from '../../components/breadcrumb';
import { useLogoutConfirm } from '../../components/logout-confirm';
import content from '../../../content.json';

const t = content.myAccount;
interface NavItem {
  to: string;
  label: string;
  icon: string;
  /** Match only the exact path (for the index route) rather than every nested path under it. */
  end?: boolean;
}

/** The customer account pages: the sidebar (desktop) and the dashboard cards (mobile) both read this. */
export const NAV_ITEMS: NavItem[] = [
  { to: '/my-dashboard', label: t.nav.dashboard, icon: 'dashboard' },
  { to: '/my-account', label: t.nav.profile, icon: 'person', end: true },
  { to: '/orders', label: t.nav.orders, icon: 'receipt_long' },
  {
    to: '/my-account/wishlist',
    label: t.nav.wishlist,
    icon: 'favorite_border',
  },
  { to: '/my-account/cart', label: t.nav.cart, icon: 'shopping_cart' },
  { to: '/my-account/support', label: t.nav.support, icon: 'support' },
];

/**
 * Storefront "My Account" shell: a small nav (reusing the same `entity-list`/`.active` row
 * styling used for selectable lists elsewhere, not a new sidebar component) plus the routed
 * page content. Wraps its subtree in `AccountProvider` — the localStorage profile/address
 * store — the same way `AdminLayout` does, since the profile page here renders the shared
 * `ProfileForm` too. This is deliberately NOT `AdminLayout`: customers must never see the
 * admin-console chrome, even mostly empty.
 */
export function MyAccountLayout() {
  const { bootstrap, signOut } = useAuth();
  const location = useLocation();

  // The breadcrumb names the page from the nav item that matches the path.
  const currentPage =
    NAV_ITEMS.find((item) => item.to === location.pathname)?.label ??
    t.fallbackPage;

  const dualRole = bootstrap ? isDualRoleUser(bootstrap) : false;
  const switchToVendor = () => {
    setExperienceMode('vendor');
  };

  const { requestLogout, LogoutDialog } = useLogoutConfirm(() => {
    signOut();
    showSnackbar(t.loggedOut, { variant: 'success' });
  });

  // Staff use the admin console; a pasted /my-dashboard (or any customer account URL) goes there.
  if (bootstrap && !isCustomerAccountUser(bootstrap)) {
    return <Navigate to="/account/dashboard" replace />;
  }

  return (
    <AccountProvider>
      <div className="my-account-shell">
        <div className="my-account-shell__breadcrumb">
          <Breadcrumb
            items={[{ label: t.home, to: '/' }, { label: currentPage }]}
          />
        </div>
        <nav className="my-account-nav" aria-label={t.navLabel}>
          <ul className="entity-list">
            {/* Profile */}
            <li className="my-account-nav__profile">
              <sky-tile-card
                icon="person"
                icon-shape="full"
                headline={bootstrap?.user.email ?? bootstrap?.user.phone ?? ''}
                align="center"
                color="none"
                variant="filled"
              />
            </li>

            <Divider />

            {/* Navigation */}
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `entity-list__item my-account-nav__link${
                      isActive ? ' active' : ''
                    }`
                  }
                >
                  <span className="role-list__name">
                    <Icon className="my-account-nav__icon" aria-hidden="true">
                      {item.icon}
                    </Icon>
                    {item.label}
                  </span>
                </NavLink>
              </li>
            ))}

            {/* Vendor dashboard */}
            {dualRole && (
              <li>
                <NavLink
                  to="/account/dashboard"
                  onClick={switchToVendor}
                  className="entity-list__item my-account-nav__link"
                >
                  <span className="role-list__name">
                    <Icon className="my-account-nav__icon" aria-hidden="true">
                      storefront
                    </Icon>
                    {t.switchToMember}
                  </span>
                </NavLink>
              </li>
            )}

            {/* Divider before logout */}
            <li className="my-account-nav__divider">
              <Divider />
            </li>

            {/* Logout */}
            <li className="my-account-nav__logout">
              <button
                type="button"
                className="entity-list__item"
                onClick={requestLogout}
              >
                <span className="role-list__name">
                  <Icon className="my-account-nav__icon" aria-hidden="true">
                    logout
                  </Icon>
                  {t.logout}
                </span>
              </button>
            </li>
          </ul>
        </nav>

        <div className="my-account-shell__content">
          <Suspense fallback={<RouteFallback inShell />}>
            <Outlet />
          </Suspense>
        </div>
        {LogoutDialog}
      </div>
    </AccountProvider>
  );
}

export default MyAccountLayout;
