import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { lazy, type ReactNode } from 'react';
import { RequireAuth, RequirePermission, useAuth } from '@skylabs-monorepo/shared-auth/react';
import { PublicLayout } from './layouts/public-layout';
import { useShadowLinkNavigation } from '../hooks/use-shadow-link-navigation';
import { AuthLayout } from './layouts/auth-layout';
import { AdminLayout, AdminLoading } from './layouts/admin-layout';
import { AdminPage } from './admin/admin-page';
import { RouteFallback } from './components/loading-skeleton/page-skeletons';
import Home from './pages/home/home';
import NotFound from './pages/not-found/not-found';
import Blog, { BlogCategory } from './pages/blog/blog';
import Category from './pages/category/category';
import { CategoriesIndex } from './pages/categories/categories';
import About from './pages/about/about';
import HelpCenter from './pages/help-center/help-center';
import Contact from './pages/contact/contact';
import Careers from './pages/careers/careers';
import { BecomeVendor } from './pages/become-vendor/become-vendor';
import HowItWorks from './pages/how-it-works/how-it-works';
import WebsitePage from './pages/website-page/website-page';
import DealDetail from './pages/deal-detail/deal-detail';
import { ListingPage } from './pages/listing/listing-page';
import { ScrollToTop } from './components/ScrollToTop';

// Route-level code splitting. Pages that are prerendered (prerender/routes.ts) stay static imports:
// `renderToString` does not wait for Suspense, so a lazy page would be served as its fallback.
const Showcase = lazy(() => import('./pages/showcase/showcase'));
const BlogDetail = lazy(() => import('./pages/blog-detail/blog-detail'));
const SignIn = lazy(() => import('./pages/sign-in/sign-in'));
const GoogleOAuthCallback = lazy(() => import('./pages/google-oauth-callback/google-oauth-callback'));
const Otp = lazy(() => import('./pages/otp/otp'));
const ChooseExperience = lazy(() => import('./pages/choose-experience/choose-experience').then((m) => ({ default: m.ChooseExperience })));
const Profile = lazy(() => import('./pages/account/profile'));
const MyProfileSettings = lazy(() => import('./pages/account/settings/settings').then((m) => ({ default: m.MyProfileSettings })));
const Dashboard = lazy(() => import('./pages/account/dashboard'));
const RoleManagement = lazy(() => import('./pages/account/roles/roles').then((m) => ({ default: m.RoleManagement })));
const UserManagement = lazy(() => import('./pages/account/users/users').then((m) => ({ default: m.UserManagement })));
const UserDetailPage = lazy(() => import('./pages/account/users/user-detail-page').then((m) => ({ default: m.UserDetailPage })));
const RoleConflictsPage = lazy(() => import('./pages/account/users/role-conflicts-page').then((m) => ({ default: m.RoleConflictsPage })));
const AuditLogs = lazy(() => import('./pages/account/audit-logs/audit-logs').then((m) => ({ default: m.AuditLogs })));
const VendorManagement = lazy(() => import('./pages/account/vendors/vendors').then((m) => ({ default: m.VendorManagement })));
const VendorNewPage = lazy(() => import('./pages/account/vendors/vendor-new-page').then((m) => ({ default: m.VendorNewPage })));
const VendorDetailPage = lazy(() => import('./pages/account/vendors/vendor-detail-page').then((m) => ({ default: m.VendorDetailPage })));
const BranchFormPage = lazy(() => import('./pages/account/vendors/branch-form-page').then((m) => ({ default: m.BranchFormPage })));
const DealFormPage = lazy(() => import('./pages/account/vendors/deal-form-page').then((m) => ({ default: m.DealFormPage })));
const TherapistFormPage = lazy(() => import('./pages/account/vendors/therapist-form-page').then((m) => ({ default: m.TherapistFormPage })));
const ProductFormPage = lazy(() => import('./pages/account/vendors/product-form-page').then((m) => ({ default: m.ProductFormPage })));
const CustomerManagement = lazy(() => import('./pages/account/customers/customers').then((m) => ({ default: m.CustomerManagement })));
const CustomerDetailPage = lazy(() => import('./pages/account/customers/customer-detail-page').then((m) => ({ default: m.CustomerDetailPage })));
const CustomerOrderInvoicePage = lazy(() => import('./pages/account/customers/customer-order-invoice-page').then((m) => ({ default: m.CustomerOrderInvoicePage })));
const BranchList = lazy(() => import('./pages/account/vendors/branch-list').then((m) => ({ default: m.BranchList })));
const DealList = lazy(() => import('./pages/account/vendors/deal-list').then((m) => ({ default: m.DealList })));
const TherapistList = lazy(() => import('./pages/account/vendors/therapist-list').then((m) => ({ default: m.TherapistList })));
const VendorBusinessProfile = lazy(() => import('./pages/account/vendors/vendor-business-profile').then((m) => ({ default: m.VendorBusinessProfile })));
const VendorBranchesDeals = lazy(() => import('./pages/account/vendors/vendor-branches-deals').then((m) => ({ default: m.VendorBranchesDeals })));
const VendorCustomers = lazy(() => import('./pages/account/vendors/vendor-customers').then((m) => ({ default: m.VendorCustomers })));
const VendorTherapists = lazy(() => import('./pages/account/vendors/vendor-therapists').then((m) => ({ default: m.VendorTherapists })));
const VendorDeals = lazy(() => import('./pages/account/vendors/vendor-deals').then((m) => ({ default: m.VendorDeals })));
const VendorProducts = lazy(() => import('./pages/account/vendors/vendor-products').then((m) => ({ default: m.VendorProducts })));
const CategoryManagement = lazy(() => import('./pages/account/masters/categories').then((m) => ({ default: m.CategoryManagement })));
const CategoryFormPage = lazy(() => import('./pages/account/masters/category-form-page').then((m) => ({ default: m.CategoryFormPage })));
const PopularTagManagement = lazy(() => import('./pages/account/masters/popular-tags').then((m) => ({ default: m.PopularTagManagement })));
const PopularTreatmentManagement = lazy(() => import('./pages/account/masters/popular-treatments').then((m) => ({ default: m.PopularTreatmentManagement })));
const PromotionManagement = lazy(() => import('./pages/account/masters/promotions').then((m) => ({ default: m.PromotionManagement })));
const PromotionFormPage = lazy(() => import('./pages/account/masters/promotion-form-page').then((m) => ({ default: m.PromotionFormPage })));
const HomeHeroManagement = lazy(() => import('./pages/account/masters/home-hero').then((m) => ({ default: m.HomeHeroManagement })));
const HomeHeroBuilder = lazy(() => import('./pages/account/masters/home-hero-builder').then((m) => ({ default: m.HomeHeroBuilder })));
const HomeTagSectionsManagement = lazy(() => import('./pages/account/masters/home-tag-sections').then((m) => ({ default: m.HomeTagSectionsManagement })));
const HomeTagSectionsStatePage = lazy(() => import('./pages/account/masters/home-tag-sections-state').then((m) => ({ default: m.HomeTagSectionsStatePage })));
const HomeTagSectionsBuilder = lazy(() => import('./pages/account/masters/home-tag-sections-builder').then((m) => ({ default: m.HomeTagSectionsBuilder })));
const BlogList = lazy(() => import('./pages/account/cms/blog-list').then((m) => ({ default: m.BlogList })));
const BlogFormPage = lazy(() => import('./pages/account/cms/blog-form-page').then((m) => ({ default: m.BlogFormPage })));
const BlogDetailAdmin = lazy(() => import('./pages/account/cms/blog-detail-admin').then((m) => ({ default: m.BlogDetailAdmin })));
const BlogCategoriesList = lazy(() => import('./pages/account/cms/blog-categories-list').then((m) => ({ default: m.BlogCategoriesList })));
const AboutUsPage = lazy(() => import('./pages/account/cms/about-us').then((m) => ({ default: m.AboutUsPage })));
const ContactUsPage = lazy(() => import('./pages/account/cms/contact-us').then((m) => ({ default: m.ContactUsPage })));
const FaqList = lazy(() => import('./pages/account/cms/faq-list').then((m) => ({ default: m.FaqList })));
const HowItWorksPage = lazy(() => import('./pages/account/cms/how-it-works').then((m) => ({ default: m.HowItWorksPage })));
const CareersPage = lazy(() => import('./pages/account/cms/careers').then((m) => ({ default: m.CareersPage })));
const CareersJobFormPage = lazy(() => import('./pages/account/cms/careers-job-form-page').then((m) => ({ default: m.CareersJobFormPage })));
const LegalPagesList = lazy(() => import('./pages/account/cms/legal-pages-list').then((m) => ({ default: m.LegalPagesList })));
const LegalPageFormPage = lazy(() => import('./pages/account/cms/legal-page-form-page').then((m) => ({ default: m.LegalPageFormPage })));
const SocialMediaList = lazy(() => import('./pages/account/cms/social-media-list').then((m) => ({ default: m.SocialMediaList })));
const ProductManagement = lazy(() => import('./pages/account/products/products').then((m) => ({ default: m.ProductManagement })));
const OrderManagement = lazy(() => import('./pages/account/orders/orders').then((m) => ({ default: m.OrderManagement })));
const OrderDetailPage = lazy(() => import('./pages/account/orders/order-detail-page').then((m) => ({ default: m.OrderDetailPage })));
const Reports = lazy(() => import('./pages/account/reports/reports').then((m) => ({ default: m.Reports })));
const AccountsOverviewPage = lazy(() => import('./pages/account/accounts/accounts-overview').then((m) => ({ default: m.AccountsOverviewPage })));
const CustomerPaymentsPage = lazy(() => import('./pages/account/accounts/customer-payments').then((m) => ({ default: m.CustomerPaymentsPage })));
const VendorSettlementsPage = lazy(() => import('./pages/account/accounts/vendor-settlements').then((m) => ({ default: m.VendorSettlementsPage })));
const VendorSettlementDetailPage = lazy(() => import('./pages/account/accounts/vendor-settlement-detail').then((m) => ({ default: m.VendorSettlementDetailPage })));
const RefundsDisputesPage = lazy(() => import('./pages/account/accounts/refunds-disputes').then((m) => ({ default: m.RefundsDisputesPage })));
const VendorOrdersPage = lazy(() => import('./pages/account/vendor-portal/vendor-orders-page').then((m) => ({ default: m.VendorOrdersPage })));
const FulfilmentHistoryPage = lazy(() => import('./pages/account/vendor-portal/fulfilment-history-page').then((m) => ({ default: m.FulfilmentHistoryPage })));
const ScanQrPage = lazy(() => import('./pages/account/vendor-portal/scan-qr-page').then((m) => ({ default: m.ScanQrPage })));
const VoucherFulfilmentPage = lazy(() => import('./pages/account/vendor-portal/voucher-fulfilment-page').then((m) => ({ default: m.VoucherFulfilmentPage })));
const VendorOrderDetailPage = lazy(() => import('./pages/account/vendor-portal/vendor-order-detail-page').then((m) => ({ default: m.VendorOrderDetailPage })));
const VendorCustomerDetailPage = lazy(() => import('./pages/account/vendor-portal/vendor-customer-detail-page').then((m) => ({ default: m.VendorCustomerDetailPage })));
const EarningsPayouts = lazy(() => import('./pages/account/vendor-portal/earnings-payouts').then((m) => ({ default: m.EarningsPayouts })));
const SystemSettingsPage = lazy(() => import('./pages/account/system-settings/system-settings').then((m) => ({ default: m.SystemSettingsPage })));
const NotificationsPage = lazy(() => import('./pages/account/notifications/notifications').then((m) => ({ default: m.NotificationsPage })));
const Search = lazy(() => import('./pages/search/search'));
const Orders = lazy(() => import('./pages/orders/orders').then((m) => ({ default: m.Orders })));
const OrderDetail = lazy(() => import('./pages/orders/order-detail').then((m) => ({ default: m.OrderDetail })));
const Invoice = lazy(() => import('./pages/invoice/invoice').then((m) => ({ default: m.Invoice })));
const OrderResult = lazy(() => import('./pages/order-result/order-result').then((m) => ({ default: m.OrderResult })));
const Cart = lazy(() => import('./pages/cart/cart').then((m) => ({ default: m.Cart })));
const Wishlist = lazy(() => import('./pages/wishlist/wishlist'));
const Checkout = lazy(() => import('./pages/checkout/checkout'));
const ProductDetail = lazy(() => import('./pages/product-detail/product-detail'));
const VendorPage = lazy(() => import('./pages/vendor/vendor'));
const TherapistDetail = lazy(() => import('./pages/therapist-detail/therapist-detail'));
const MyAccountLayout = lazy(() => import('./pages/my-account/my-account-layout').then((m) => ({ default: m.MyAccountLayout })));
const MyAccountProfile = lazy(() => import('./pages/my-account/profile').then((m) => ({ default: m.MyAccountProfile })));
const CustomerDashboard = lazy(() => import('./pages/customer-dashboard/customer-dashboard'));
const Support = lazy(() => import('./pages/support/support').then((m) => ({ default: m.Support })));

// Route-level code splitting. Pages that are prerendered (see prerender/routes.ts) stay static imports above:
// `renderToString` does not wait for Suspense, so a lazy page would be served as its fallback.
/**
 * `/account/vendors` serves three audiences under different permission keys: admins hold
 * `members:view`, vendor-role users hold `members:custom` (never `view` — that would also
 * unlock the admin "list every vendor" endpoint, see vendors.tsx's doc comment) plus the
 * narrower `vendor-portal:view` that only surfaces the "My Business" sidebar item.
 * `RequirePermission` only checks a single action, so this route needs its own small
 * OR-of-three-actions guard instead — kept local here rather than changing the shared
 * `RequirePermission` component used by every other route in the app.
 */

/** Old `/account/members/...` links (bookmarks, notification metadata) land on the vendors route. */
function LegacyMemberRedirect() {
  const { pathname, search } = useLocation();
  return <Navigate to={`${pathname.replace('/account/members', '/account/vendors')}${search}`} replace />;
}

/** Old `/account/accounts/member-settlements...` links land on the vendor-settlements route. */
function LegacyMemberSettlementsRedirect() {
  const { pathname, search } = useLocation();
  return (
    <Navigate to={`${pathname.replace('/account/accounts/member-settlements', '/account/accounts/vendor-settlements')}${search}`} replace />
  );
}

function VendorsRouteGuard({ children }: { children: ReactNode }) {
  const { can } = useAuth();
  if (!can('members', 'view') && !can('members', 'custom') && !can('vendor-portal.profile', 'view')) {
    return <Navigate to="/account/profile" replace />;
  }
  return <>{children}</>;
}

/**
 * `/account/orders/:orderId` — Bug 1 fix. The backend (`GET /orders/:id`) already correctly
 * scopes a vendor caller to their own order items (`scopeOrderItemsToVendor`), but the route used
 * to be gated on the bare `orders:view` permission alone, which a plain `vendor` role never holds
 * (only `vendor-portal.orders:*` — deliberately, so a member never gets the admin-wide "Orders"
 * sidebar node). That made the frontend guard STRICTER than the API it gates, silently bouncing a
 * member's own "View Order" click to `/account/profile`. Same OR-of-two-permissions shape
 * `orders.tsx`'s own "Change status" action already uses (`can('orders','status_change') ||
 * can('vendors','custom')`), mirroring the backend's `requireOrdersOrVendorSelf`.
 */
export function OrderDetailRouteGuard({ children }: { children: ReactNode }) {
  const { can } = useAuth();
  if (!can('orders', 'view') && !can('vendors', 'custom')) {
    return <Navigate to="/account/profile" replace />;
  }
  return <>{children}</>;
}

function BranchFormPageRoute() {
  const { token } = useAuth();
  return <BranchFormPage token={token} />;
}

function DealFormPageRoute() {
  const { token } = useAuth();
  return <DealFormPage token={token} />;
}

function MemberDealFormPageRoute() {
  const { token } = useAuth();
  return <DealFormPage token={token} surface="member" />;
}

function TherapistFormPageRoute() {
  const { token } = useAuth();
  return <TherapistFormPage token={token} />;
}

function ProductFormPageRoute() {
  const { token } = useAuth();
  return <ProductFormPage token={token} />;
}

export function AppRoutes() {
  useShadowLinkNavigation();
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<PublicLayout />}>
          {/* ── Consumer storefront ── */}
          <Route path="/" element={<Home />} />
          <Route path="/explore" element={<Search />} />
          {/* Customer catalogue — Category → Sub-category → Service/Product → Deal — backed by
            `GET /catalog/*`. `/categories` is the "browse all categories" entry point (formerly
            the marketplace route namespace, retired once this page absorbed its real-API data
            source). */}
          <Route path="/categories" element={<CategoriesIndex />} />
          <Route path="/category/:slug" element={<Category />} />
          <Route path="/category/:slug/:city" element={<Category />} />
          <Route path="/deal/:slug" element={<DealDetail />} />
          <Route path="/deals" element={<ListingPage key="deals" kind="deals" />} />
          <Route path="/deals/:city" element={<ListingPage key="deals" kind="deals" />} />
          <Route path="/products" element={<ListingPage key="products" kind="products" />} />
          <Route path="/products/:slug" element={<ProductDetail />} />
          <Route path="/vendor/:slug" element={<VendorPage />} />
          {/* Therapist as an independent, directly browsable/purchasable entity — never reachable
            only via a Deal's page (see msd-api's Therapist schema doc comment). */}
          <Route path="/therapists" element={<ListingPage key="therapists" kind="therapists" />} />
          <Route path="/therapists/:city" element={<ListingPage key="therapists" kind="therapists" />} />
          <Route path="/therapist/:slug" element={<TherapistDetail />} />
          {/* Cart / Wishlist / Checkout — plain PublicLayout children (Header+Footer, no sidebar),
            exactly as they worked before the Customer Sidebar fix. These are NOT part of the
            Customer Sidebar — they stay reachable from the existing Header cart/wishlist icons,
            same route, same page, same layout as always. */}
          <Route
            path="/cart"
            element={
              <RequireAuth fallback={<RouteFallback />}>
                <Cart />
              </RequireAuth>
            }
          />
          <Route
            path="/wishlist"
            element={
              <RequireAuth fallback={<RouteFallback />}>
                <Wishlist />
              </RequireAuth>
            }
          />
          <Route
            path="/checkout"
            element={
              <RequireAuth fallback={<RouteFallback />}>
                <Checkout />
              </RequireAuth>
            }
          />

          {/* Customer account pages (Orders/Order Detail) — nested INSIDE PublicLayout so
            the site Header/Footer stay mounted around them, reusing the SAME existing
            `MyAccountLayout` (full sidebar: Profile & Addresses/Orders/Wishlist/Cart/
            Payment History/Invoices/Settings — see my-account-layout.tsx's NAV_ITEMS) that
            `/my-account/*` uses below, not a cut-down sidebar. `MyAccountLayout` itself never
            renders a header/footer, so nesting it here (inside PublicLayout) is what keeps
            Header, Footer, and the full sidebar all mounted together for these routes — the same
            component instance is reused a second time, unwrapped, for `/my-account/*` further
            down, exactly as it already was before any of this. Cart/Wishlist/Checkout
            deliberately stay OUTSIDE this block (see above) even though the sidebar's own
            NAV_ITEMS still links to them — clicking those links just navigates to the
            sidebar-less Cart/Wishlist routes above, same as clicking the Header icons. */}
          {/* Customer account pages WITH sidebar */}
          <Route
            element={
              <RequireAuth fallback={<RouteFallback />}>
                <MyAccountLayout />
              </RequireAuth>
            }
          >
            <Route path="/my-dashboard" element={<CustomerDashboard />} />
            <Route path="/my-account" element={<MyAccountProfile />} />
            <Route path="/my-account/profile" element={<MyAccountProfile />} />
            {/* Payment status and the invoice live on each order page, so the old list URLs go to Orders. */}
            <Route path="/my-account/payments" element={<Navigate to="/orders" replace />} />
            <Route path="/my-account/invoices" element={<Navigate to="/orders" replace />} />
            <Route path="/my-account/support" element={<Support />} />
            <Route path="/orders" element={<Orders />} />
            <Route path="/my-account/cart" element={<Cart />} />
            <Route path="/my-account/wishlist" element={<Wishlist />} />
          </Route>

          {/* Customer Orders — storefront layout, without account sidebar */}
          {/* <Route
            path="/orders"
            element={
              <RequireAuth fallback={<RouteFallback />}>
                <Orders />
              </RequireAuth>
            }
          /> */}
          <Route
            path="/orders/:id"
            element={
              <RequireAuth fallback={<RouteFallback />}>
                <OrderDetail />
              </RequireAuth>
            }
          />

          {/* Order result after checkout (item 3): thank you, payment failed, waiting, error. */}
          <Route
            path="/orders/:id/confirmation"
            element={
              <RequireAuth fallback={<RouteFallback />}>
                <OrderResult />
              </RequireAuth>
            }
          />

          {/* Invoice — standalone storefront page */}
          <Route
            path="/orders/:id/invoice"
            element={
              <RequireAuth fallback={<RouteFallback />}>
                <Invoice />
              </RequireAuth>
            }
          />

          {/* ── Content pages ── */}
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/category/:slug" element={<BlogCategory />} />
          <Route path="/blog/:slug" element={<BlogDetail />} />
          <Route path="/about" element={<About />} />
          <Route path="/help-center" element={<HelpCenter />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/careers" element={<Careers />} />
          {/* Public, unauthenticated Vendor self-registration ("Become a Vendor") — the storefront
            counterpart of the admin "Add Vendor" wizard, see become-vendor.tsx's own doc
            comment. Linked from the header's "Become a Vendor" and the footer's "Partner With Us"
            entries (content.json). Old /become-member bookmarks/links only redirect below. */}
          <Route path="/become-vendor" element={<BecomeVendor />} />
          <Route path="/become-member" element={<Navigate to="/become-vendor" replace />} />
          <Route path="/how-it-works" element={<HowItWorks />} />
          {/* One legal page component for the 4 fixed WebsitePage rows (see website-page.tsx). */}
          <Route path="/privacy" element={<WebsitePage page="privacy" />} />
          <Route path="/terms" element={<WebsitePage page="terms" />} />
          <Route path="/return-refund-policy" element={<WebsitePage page="return-refund-policy" />} />
          <Route path="/cookies" element={<WebsitePage page="cookies" />} />
          <Route path="/accessibility" element={<WebsitePage page="accessibility" />} />
          <Route path="/showcase" element={<Showcase />} />
          {/* ── Catch-all 404, inside the shell so it keeps header/footer. ── */}
          <Route path="*" element={<NotFound />} />
        </Route>

        {/* ── "My Account" (Profile/Payments/Invoices/Settings) — MyAccountLayout used bare, on its
          own, exactly as before (no PublicLayout wrapper, no header/footer — see
          MyAccountLayout's own doc comment for why). This is the ORIGINAL, unmodified placement;
          the Orders block above just nests the same layout a second time, inside
          PublicLayout, for its own routes. ── */}

        {/* Auth screens use a minimal centered shell (no header/footer). */}
        <Route element={<AuthLayout />}>
          <Route path="/sign-in" element={<SignIn />} />
          <Route path="/otp" element={<Otp />} />
          <Route path="/auth/google/callback" element={<GoogleOAuthCallback />} />
          <Route
            path="/choose-experience"
            element={
              <RequireAuth fallback={<RouteFallback />}>
                <ChooseExperience />
              </RequireAuth>
            }
          />
        </Route>

        {/* Authenticated console (after login / "My account"). Every leaf below
          `/account/dashboard` and `/account/profile` is additionally gated by
          the exact `${menuKey}:view` permission the server already filtered
          `bootstrap.menu` by — belt-and-suspenders, since msd-api re-checks on
          every request. A user lacking a permission is bounced to
          `/account/profile` (RequirePermission's default fallback). */}
        <Route
          element={
            <RequireAuth fallback={<AdminLoading />}>
              <AdminLayout />
            </RequireAuth>
          }
        >
          <Route path="/account" element={<Navigate to="/account/profile" replace />} />
          <Route
            path="/account/dashboard"
            element={
              <RequirePermission menuKey="dashboard">
                <Dashboard />
              </RequirePermission>
            }
          />
          <Route path="/account/profile" element={<Profile />} />

          <Route
            path="/account/customers"
            element={
              <RequirePermission menuKey="customers">
                <CustomerManagement />
              </RequirePermission>
            }
          />
          {/* One customer's own page: real routes (not tabs), same shape as Member Detail's
            `/account/vendors/:memberId`/`:section` below — see `customer-detail-page.tsx`'s own
            doc comment. The static `/account/customers` list route above always wins over this
            dynamic segment. */}
          <Route
            path="/account/customers/:customerId"
            element={
              <RequirePermission menuKey="customers">
                <CustomerDetailPage />
              </RequirePermission>
            }
          />
          <Route
            path="/account/customers/:customerId/:section"
            element={
              <RequirePermission menuKey="customers">
                <CustomerDetailPage />
              </RequirePermission>
            }
          />
          {/* Customer-scoped Order Detail/Invoice — reuses the same `OrderDetailPage`/
            `CustomerOrderInvoicePage` the order-wide routes below use; `OrderDetailPage` itself
            layers the `:customerId` ownership check on top of `GET /orders/:id` (see its own doc
            comment). */}
          <Route
            path="/account/customers/:customerId/orders/:orderId"
            element={
              <RequirePermission menuKey="customers">
                <OrderDetailPage />
              </RequirePermission>
            }
          />
          <Route
            path="/account/customers/:customerId/orders/:orderId/invoice"
            element={
              <RequirePermission menuKey="customers">
                <CustomerOrderInvoicePage />
              </RequirePermission>
            }
          />
          <Route path="/account/members" element={<LegacyMemberRedirect />} />
          <Route path="/account/members/*" element={<LegacyMemberRedirect />} />
          <Route
            path="/account/vendors"
            element={
              <VendorsRouteGuard>
                <VendorManagement />
              </VendorsRouteGuard>
            }
          />
          {/* Add vendor: the short form. Same route guard as /account/vendors; VendorNewPage itself
            checks the finer-grained `members:create` action and shows an empty state otherwise
            (the backend route is the real enforcement either way). */}
          <Route
            path="/account/vendors/new"
            element={
              <VendorsRouteGuard>
                <VendorNewPage />
              </VendorsRouteGuard>
            }
          />
          {/* One vendor's own page: status actions in the header and seven tabs, each tab its
            own URL (`:section`) so the back button and shared links land on the same tab.
            Admin only: VendorDetailPage checks `members:view` itself, and every API call it
            makes is permission-gated server-side. The static `new` route above wins over this
            dynamic segment. */}
          <Route
            path="/account/vendors/:memberId"
            element={
              <VendorsRouteGuard>
                <VendorDetailPage />
              </VendorsRouteGuard>
            }
          />
          <Route
            path="/account/vendors/:memberId/:section"
            element={
              <VendorsRouteGuard>
                <VendorDetailPage />
              </VendorsRouteGuard>
            }
          />
          {/* Branch add/edit — real pages, never a popup (see the branch-management design spec).
            The static `new` segment wins over the dynamic `:branchId` below it. */}
          <Route
            path="/account/vendors/:vendorId/branches/new"
            element={
              <VendorsRouteGuard>
                <BranchFormPageRoute />
              </VendorsRouteGuard>
            }
          />
          <Route
            path="/account/vendors/:vendorId/branches/:branchId"
            element={
              <VendorsRouteGuard>
                <BranchFormPageRoute />
              </VendorsRouteGuard>
            }
          />
          {/* Deal add/edit — same real-page pattern as Branch above, never a popup. The static
            `new` segment wins over the dynamic `:dealId` below it. */}
          <Route
            path="/account/vendors/:vendorId/deals/new"
            element={
              <VendorsRouteGuard>
                <DealFormPageRoute />
              </VendorsRouteGuard>
            }
          />
          <Route
            path="/account/vendors/:vendorId/deals/:dealId"
            element={
              <VendorsRouteGuard>
                <DealFormPageRoute />
              </VendorsRouteGuard>
            }
          />
          {/* Therapist add/edit — same real-page pattern as Branch/Deal above, never a popup.
            The static `new` segment wins over the dynamic `:therapistId` below it. */}
          <Route
            path="/account/vendors/:vendorId/therapists/new"
            element={
              <VendorsRouteGuard>
                <TherapistFormPageRoute />
              </VendorsRouteGuard>
            }
          />
          <Route
            path="/account/vendors/:vendorId/therapists/:therapistId"
            element={
              <VendorsRouteGuard>
                <TherapistFormPageRoute />
              </VendorsRouteGuard>
            }
          />
          {/* Product add/edit — same real-page pattern as Branch/Deal/Therapist above, never a
            popup. The static `new` segment wins over the dynamic `:productId` below it. */}
          <Route
            path="/account/vendors/:vendorId/products/new"
            element={
              <VendorsRouteGuard>
                <ProductFormPageRoute />
              </VendorsRouteGuard>
            }
          />
          <Route
            path="/account/vendors/:vendorId/products/:productId"
            element={
              <VendorsRouteGuard>
                <ProductFormPageRoute />
              </VendorsRouteGuard>
            }
          />
          {/* Self-service split of the old combined "My Business" page — "Business Profile" and
            "Branches & Deals" as two distinct nav items, both gated by `vendor-portal:view`
            (the same narrow permission that used to gate the single combined page, granted
            only to the `vendor` role — see vendors.tsx's `VendorsRouteGuard` doc comment). */}
          <Route
            path="/account/vendor-profile"
            element={
              <RequirePermission menuKey="vendor-portal.profile">
                <VendorBusinessProfile />
              </RequirePermission>
            }
          />
          <Route
            path="/account/vendor-branches-deals"
            element={
              <RequirePermission menuKey="vendor-portal.branches">
                <VendorBranchesDeals />
              </RequirePermission>
            }
          />
          {/* Vendor-facing flat "Deals / Packages" — same `vendor-portal:view` permission, same
            underlying deals data as "Branches" above, just merged across all of the vendor's
            branches into one table instead of one-branch-at-a-time. */}
          <Route
            path="/account/vendor-deals"
            element={
              <RequirePermission menuKey="vendor-portal.deals">
                <VendorDeals />
              </RequirePermission>
            }
          />
          {/* The member's own deal form: the same page staff use (PLANNING §2.7). */}
          <Route
            path="/account/vendor-deals/new"
            element={
              <RequirePermission menuKey="vendor-portal.deals" action="create">
                <MemberDealFormPageRoute />
              </RequirePermission>
            }
          />
          <Route
            path="/account/vendor-deals/:dealId"
            element={
              <RequirePermission menuKey="vendor-portal.deals" action="edit">
                <MemberDealFormPageRoute />
              </RequirePermission>
            }
          />
          {/* Vendor-facing Customers list — reuses `vendor-portal:view` too, so it's visible with
            zero seed.ts/permission changes (same one-permissionKey-many-nodes pattern as
            orders above). Data itself is scoped `members:custom` server-side. */}
          <Route
            path="/account/vendor-customers"
            element={
              <RequirePermission menuKey="vendor-portal.customers">
                <VendorCustomers />
              </RequirePermission>
            }
          />
          {/* Vendor-facing Therapists CRUD — reuses `vendor-portal:view` too (same one-permissionKey-
            many-nodes pattern as Customers above). Data itself is scoped `members:custom` server-side. */}
          <Route
            path="/account/vendor-therapists"
            element={
              <RequirePermission menuKey="vendor-portal.therapists">
                <VendorTherapists />
              </RequirePermission>
            }
          />
          {/* Vendor-facing "Product" — same self-service /vendors/me/products* routes
            (`members:custom`) the onboarding wizard's admin-on-behalf Products step already
            uses, just the ongoing-management surface. Never the read-only admin oversight
            `/account/products` page below. */}
          <Route
            path="/account/vendor-products"
            element={
              <RequirePermission menuKey="vendor-portal.products">
                <VendorProducts />
              </RequirePermission>
            }
          />
          {/* Vendor-facing "Orders" — no tabs: a "Scan customer QR" entry point, the vendor's own
            still-open deals/therapist-bookings and products (`GET /vouchers/pending-fulfilment`),
            then the existing order history (`<OrderManagement scope="member" />`, its GET/PATCH
            calls already force-scoped to the caller's own vendorId server-side —
            order.service.ts#listOrders). No manual voucher-code entry anywhere — a service
            voucher can only be advanced by scanning it. Same route, no new menu node — the whole
            voucher router is gated `vendor-portal.orders:custom` server-side either way. */}
          <Route
            path="/account/vendor-orders"
            element={
              <RequirePermission menuKey="vendor-portal.orders">
                <VendorOrdersPage />
              </RequirePermission>
            }
          />
          {/* Camera-only QR scanner — the only way a service voucher's code is ever identified
            (no manual entry). Runs the real `verifyVoucher` check on every decode before
            navigating anywhere. Gated `vendor-portal.orders:custom`, same as the rest of this
            surface. */}
          <Route
            path="/account/vendor-orders/scan"
            element={
              <RequirePermission menuKey="vendor-portal.orders" action="custom">
                <ScanQrPage />
              </RequirePermission>
            }
          />
          {/* History behind the Orders page's Service Scanned / Product Delivered tiles. The API
            (`GET /vouchers/history`) is gated `vendor-portal.orders:custom` like the rest of the
            voucher router. */}
          <Route
            path="/account/vendor-orders/history/:type"
            element={
              <RequirePermission menuKey="vendor-portal.orders" action="custom">
                <FulfilmentHistoryPage />
              </RequirePermission>
            }
          />
          {/* Voucher Fulfilment page (Valid voucher → In service → Done) — reached from a scan,
            but re-runs the FULL server-side check on every mount regardless of how it was opened
            (typing this URL directly works identically). `voucherCode` (not the entitlement's id)
            is the only identifier the voucher API accepts, is DB-unique and permanent. Gated
            `vendor-portal.orders:custom` — the same action key the whole `vouchers.routes.ts`
            router requires. */}
          <Route
            path="/account/vendor-orders/verify/:code"
            element={
              <RequirePermission menuKey="vendor-portal.orders" action="custom">
                <VoucherFulfilmentPage />
              </RequirePermission>
            }
          />
          {/* Vendor-only Order Detail — order id/date/customer phone/paid amount + one row per
            item with its own status/action (Picked up / Ship / Waiting for scan / In service /
            Completed). A new, small page rather than a further extension of the shared, 3-call-
            site `OrderDetailPage` below — reuses the same `GET /orders/:id`, already vendor-
            scoped server-side (order.service.ts#getOrderOrThrow). View-level gate; the page's own
            per-item action buttons each check the `custom` action before rendering. */}
          <Route
            path="/account/vendor-orders/:orderId"
            element={
              <RequirePermission menuKey="vendor-portal.orders">
                <VendorOrderDetailPage />
              </RequirePermission>
            }
          />
          {/* Member-scoped, read-only Customer Detail page — Bug 2 fix (no member-scoped customer
            page existed anywhere before this). Data comes from `GET /vendors/me/customers/:id`
            (gated `vendors:custom` server-side); no status-change actions (a member can't edit a
            customer). Reached from the Vendor Customers list and from a future "View Customer"
            link on Order Details. */}
          <Route
            path="/account/vendor-customers/:customerId"
            element={
              <RequirePermission menuKey="vendor-portal.customers">
                <VendorCustomerDetailPage />
              </RequirePermission>
            }
          />
          {/* "Earnings & Payouts" — repurposes the old "Payments" stub (see settlements.routes.ts
            / accounts routing for the Super-Admin equivalent); read-only for the member, no
            payout controls (those are super-admin-only, see vendor-settlement-detail.tsx). */}
          <Route
            path="/account/vendor-payments"
            element={
              <RequirePermission menuKey="vendor-portal.payments">
                <EarningsPayouts />
              </RequirePermission>
            }
          />
          <Route
            path="/account/vendor-reports"
            element={
              <RequirePermission menuKey="vendor-portal.reports">
                <AdminPage title="Reports" subtitle="Module coming soon." />
              </RequirePermission>
            }
          />
          {/* Accounts, Member Settlements & Purchase Verification (Super-Admin console) — see
            packages/shared-menu/src/msd-menu.json's "accounts" group for the exact routes/
            permissionKeys these mirror. */}
          <Route
            path="/account/accounts/overview"
            element={
              <RequirePermission menuKey="accounts.overview">
                <AccountsOverviewPage />
              </RequirePermission>
            }
          />
          <Route
            path="/account/accounts/customer-payments"
            element={
              <RequirePermission menuKey="accounts.customer-payments">
                <CustomerPaymentsPage />
              </RequirePermission>
            }
          />
          <Route path="/account/accounts/member-settlements" element={<LegacyMemberSettlementsRedirect />} />
          <Route path="/account/accounts/member-settlements/*" element={<LegacyMemberSettlementsRedirect />} />
          <Route
            path="/account/accounts/vendor-settlements"
            element={
              <RequirePermission menuKey="accounts.member-settlements">
                <VendorSettlementsPage />
              </RequirePermission>
            }
          />
          <Route
            path="/account/accounts/vendor-settlements/:vendorId"
            element={
              <RequirePermission menuKey="accounts.member-settlements">
                <VendorSettlementDetailPage />
              </RequirePermission>
            }
          />
          <Route
            path="/account/accounts/refunds-disputes"
            element={
              <RequirePermission menuKey="accounts.refunds-disputes">
                <RefundsDisputesPage />
              </RequirePermission>
            }
          />
          <Route
            path="/account/branches"
            element={
              <RequirePermission menuKey="vendors.branches">
                <BranchList />
              </RequirePermission>
            }
          />
          <Route
            path="/account/deals"
            element={
              <RequirePermission menuKey="vendors.deals">
                <DealList />
              </RequirePermission>
            }
          />
          <Route
            path="/account/therapists"
            element={
              <RequirePermission menuKey="vendors.therapists">
                <TherapistList />
              </RequirePermission>
            }
          />
          <Route
            path="/account/orders"
            element={
              <RequirePermission menuKey="orders">
                <OrderManagement />
              </RequirePermission>
            }
          />
          {/* Order-wide Order Details — the same `OrderDetailPage` the customer-scoped route
            above uses, just without that route's extra ownership check (see that component's
            own doc comment). Reachable from the Orders list's "View" action and from a
            "New Order Received" notification click-through. */}
          <Route
            path="/account/orders/:orderId"
            element={
              <OrderDetailRouteGuard>
                <OrderDetailPage />
              </OrderDetailRouteGuard>
            }
          />
          <Route
            path="/account/products"
            element={
              <RequirePermission menuKey="products">
                <ProductManagement />
              </RequirePermission>
            }
          />
          {/* <Route
          path="/account/inventory"
          element={
            <RequirePermission menuKey="inventory">
              <AdminPage title="Inventory" subtitle="Module coming soon." />
            </RequirePermission>
          }
        /> */}
          <Route
            path="/account/reports"
            element={
              <RequirePermission menuKey="reports">
                <Reports />
              </RequirePermission>
            }
          />
          {/* The old `/account/payments` stub (permissionKey "payments") was removed — the
            "accounts" menu group above replaced it, per the approved plan's RBAC wiring section
            ("removes rather than duplicates it — nothing else references permissionKey:
            'payments'"). */}
          {/* No RequirePermission wrapper — every authenticated console user (Vendor or Superadmin
            alike) is entitled to their own notification inbox regardless of RBAC permissions;
            deliberately not in shared-menu's sidebar either, reachable only via the header
            bell's "View all notifications" link (see notification-bell.tsx). */}
          <Route path="/account/notifications" element={<NotificationsPage />} />
          <Route
            path="/account/masters/categories"
            element={
              <RequirePermission menuKey="masters.categories">
                <CategoryManagement scope="top" />
              </RequirePermission>
            }
          />
          <Route
            path="/account/masters/categories/new"
            element={
              <RequirePermission menuKey="masters.categories" action="create">
                <CategoryFormPage scope="top" />
              </RequirePermission>
            }
          />
          <Route
            path="/account/masters/categories/:id/edit"
            element={
              <RequirePermission menuKey="masters.categories" action="edit">
                <CategoryFormPage scope="top" />
              </RequirePermission>
            }
          />

          <Route
            path="/account/masters/sub-categories"
            element={
              <RequirePermission menuKey="masters.sub-categories">
                <CategoryManagement scope="sub" />
              </RequirePermission>
            }
          />
          <Route
            path="/account/masters/sub-categories/new"
            element={
              <RequirePermission menuKey="masters.categories" action="create">
                <CategoryFormPage scope="sub" />
              </RequirePermission>
            }
          />
          <Route
            path="/account/masters/sub-categories/:id/edit"
            element={
              <RequirePermission menuKey="masters.categories" action="edit">
                <CategoryFormPage scope="sub" />
              </RequirePermission>
            }
          />

          <Route
            path="/account/masters/deals"
            element={
              <RequirePermission menuKey="masters.deals">
                <AdminPage title="Deals" subtitle="Module coming soon." />
              </RequirePermission>
            }
          />
          <Route
            path="/account/masters/tags"
            element={
              <RequirePermission menuKey="masters.tags">
                <PopularTagManagement />
              </RequirePermission>
            }
          />
          <Route
            path="/account/masters/popular-treatments"
            element={
              <RequirePermission menuKey="masters.popular-treatments">
                <PopularTreatmentManagement />
              </RequirePermission>
            }
          />
          <Route
            path="/account/masters/promotions"
            element={
              <RequirePermission menuKey="masters.promotions">
                <PromotionManagement />
              </RequirePermission>
            }
          />
          <Route
            path="/account/masters/promotions/new"
            element={
              <RequirePermission menuKey="masters.promotions" action="create">
                <PromotionFormPage />
              </RequirePermission>
            }
          />
          <Route
            path="/account/masters/promotions/:id/edit"
            element={
              <RequirePermission menuKey="masters.promotions" action="edit">
                <PromotionFormPage />
              </RequirePermission>
            }
          />
          <Route
            path="/account/masters/home-hero"
            element={
              <RequirePermission menuKey="masters.home-hero">
                <HomeHeroManagement />
              </RequirePermission>
            }
          />
          <Route
            path="/account/masters/home-hero/:state"
            element={
              <RequirePermission menuKey="masters.home-hero">
                <HomeHeroBuilder />
              </RequirePermission>
            }
          />
          <Route
            path="/account/masters/home-tag-sections"
            element={
              <RequirePermission menuKey="masters.home-tag-sections">
                <HomeTagSectionsManagement />
              </RequirePermission>
            }
          />
          <Route
            path="/account/masters/home-tag-sections/:state"
            element={
              <RequirePermission menuKey="masters.home-tag-sections">
                <HomeTagSectionsStatePage />
              </RequirePermission>
            }
          />
          <Route
            path="/account/masters/home-tag-sections/:state/:tag"
            element={
              <RequirePermission menuKey="masters.home-tag-sections">
                <HomeTagSectionsBuilder />
              </RequirePermission>
            }
          />
          <Route
            path="/account/cms/blog"
            element={
              <RequirePermission menuKey="cms.blog.pages">
                <BlogList />
              </RequirePermission>
            }
          />
          <Route
            path="/account/cms/blog/new"
            element={
              <RequirePermission menuKey="cms.blog.pages" action="create">
                <BlogFormPage />
              </RequirePermission>
            }
          />
          <Route
            path="/account/cms/blog/:id/edit"
            element={
              <RequirePermission menuKey="cms.blog.pages" action="edit">
                <BlogFormPage />
              </RequirePermission>
            }
          />
          <Route
            path="/account/cms/blog/articles"
            element={
              <RequirePermission menuKey="cms.blog.articles">
                <BlogList scope="articles" />
              </RequirePermission>
            }
          />
          <Route
            path="/account/cms/blog/articles/new"
            element={
              <RequirePermission menuKey="cms.blog.articles" action="create">
                <BlogFormPage scope="articles" />
              </RequirePermission>
            }
          />
          <Route
            path="/account/cms/blog/articles/:id/edit"
            element={
              <RequirePermission menuKey="cms.blog.articles" action="edit">
                <BlogFormPage scope="articles" />
              </RequirePermission>
            }
          />
          <Route
            path="/account/cms/blog/articles/:id"
            element={
              <RequirePermission menuKey="cms.blog.articles">
                <BlogDetailAdmin scope="articles" />
              </RequirePermission>
            }
          />
          <Route
            path="/account/cms/blog/:id"
            element={
              <RequirePermission menuKey="cms.blog.pages">
                <BlogDetailAdmin />
              </RequirePermission>
            }
          />
          <Route
            path="/account/cms/about-us"
            element={
              <RequirePermission menuKey="cms.about-us">
                <AboutUsPage />
              </RequirePermission>
            }
          />
          <Route
            path="/account/cms/contact-us"
            element={
              <RequirePermission menuKey="cms.contact-us">
                <ContactUsPage />
              </RequirePermission>
            }
          />
          <Route
            path="/account/cms/faq"
            element={
              <RequirePermission menuKey="cms.faq">
                <FaqList />
              </RequirePermission>
            }
          />
          <Route
            path="/account/cms/blog-categories"
            element={
              <RequirePermission menuKey="cms.blog-category">
                <BlogCategoriesList />
              </RequirePermission>
            }
          />
          <Route
            path="/account/cms/how-it-works"
            element={
              <RequirePermission menuKey="cms.how-it-works">
                <HowItWorksPage />
              </RequirePermission>
            }
          />
          <Route
            path="/account/cms/careers"
            element={
              <RequirePermission menuKey="cms.careers">
                <CareersPage />
              </RequirePermission>
            }
          />
          <Route
            path="/account/cms/careers/new"
            element={
              <RequirePermission menuKey="cms.careers" action="create">
                <CareersJobFormPage />
              </RequirePermission>
            }
          />
          <Route
            path="/account/cms/careers/:id/edit"
            element={
              <RequirePermission menuKey="cms.careers" action="edit">
                <CareersJobFormPage />
              </RequirePermission>
            }
          />
          <Route
            path="/account/cms/legal-pages"
            element={
              <RequirePermission menuKey="cms.website-pages">
                <LegalPagesList />
              </RequirePermission>
            }
          />
          <Route
            path="/account/cms/legal-pages/:id/edit"
            element={
              <RequirePermission menuKey="cms.website-pages" action="edit">
                <LegalPageFormPage />
              </RequirePermission>
            }
          />
          <Route
            path="/account/cms/social-media"
            element={
              <RequirePermission menuKey="cms.social-media">
                <SocialMediaList />
              </RequirePermission>
            }
          />
          <Route
            path="/account/administration/roles"
            element={
              <RequirePermission menuKey="rbac.roles">
                <RoleManagement />
              </RequirePermission>
            }
          />
          <Route
            path="/account/administration/users"
            element={
              <RequirePermission menuKey="rbac.users">
                <UserManagement />
              </RequirePermission>
            }
          />
          <Route
            path="/account/administration/users/:userId"
            element={
              <RequirePermission menuKey="rbac.users">
                <UserDetailPage />
              </RequirePermission>
            }
          />
          <Route
            path="/account/administration/users/:userId/:section"
            element={
              <RequirePermission menuKey="rbac.users">
                <UserDetailPage />
              </RequirePermission>
            }
          />
          <Route
            path="/account/administration/role-conflicts"
            element={
              <RequirePermission menuKey="rbac.users" action="assign">
                <RoleConflictsPage />
              </RequirePermission>
            }
          />
          <Route
            path="/account/administration/audit-logs"
            element={
              <RequirePermission menuKey="rbac.audit-logs">
                <AuditLogs />
              </RequirePermission>
            }
          />
          <Route
            path="/account/settings"
            element={
              <RequirePermission menuKey="settings">
                <MyProfileSettings />
              </RequirePermission>
            }
          />
          <Route
            path="/account/system-settings"
            element={
              <RequirePermission menuKey="system-settings">
                <SystemSettingsPage />
              </RequirePermission>
            }
          />
        </Route>
      </Routes>
    </>
  );
}
