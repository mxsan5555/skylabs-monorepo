import { OpenAPIRegistry, OpenApiGeneratorV31 } from '@asteasolutions/zod-to-openapi';
import { z } from 'zod';
import {
  OtpRequestSchema,
  OtpVerifySchema,
  CsrfTokenResponseSchema,
  AuthTokensResponseSchema,
  GoogleMobileLoginSchema,
  MobileAuthTokensResponseSchema,
  RefreshTokenBodySchema,
} from '../schemas/auth.schema';
import {
  RoleUpdateSchema,
  RoleStatusUpdateSchema,
  RolePermissionsUpdateSchema,
  RolePermissionsResponseSchema,
  RoleWidgetsUpdateSchema,
  DashboardWidgetCreateSchema,
  UserCreateSchema,
  UserUpdateSchema,
  MyAddressSchema,
  UserStatusUpdateSchema,
  ImpersonateRequestSchema,
} from '../schemas/rbac.schema';
import { ErrorObjectSchema, PaginationQuerySchema } from '../schemas/common.schema';
import {
  MemberCreateSchema,
  MemberListQuerySchema,
  MemberDocumentReviewSchema,
  VendorApplicationCreateSchema,
  VendorCreateSchema,
  VendorUpdateSchema,
  VendorSelfUpdateSchema,
  MemberStatusChangeSchema,
  MemberDeleteSchema,
  BranchCreateSchema,
  BranchUpdateSchema,
  BranchStatusUpdateSchema,
  DealCreateSchema,
  DealUpdateSchema,
  DealStatusUpdateSchema,
  DealCopySchema,
  DealImageUpdateSchema,
  DealPackageCreateSchema,
  DealPackageUpdateSchema,
  DealPackageReorderSchema,
  TherapistCreateSchema,
  TherapistUpdateSchema,
  TherapistStatusUpdateSchema,
  TherapistPackageCreateSchema,
  TherapistPackageUpdateSchema,
} from '../schemas/vendor.schema';
import { CategoryCreateSchema, CategoryUpdateSchema, CategoryStatusUpdateSchema } from '../schemas/category.schema';
import {
  BlogPostCreateSchema,
  BlogPostUpdateSchema,
  BlogPostStatusUpdateSchema,
  PublicBlogPostListQuerySchema,
} from '../schemas/blog-post.schema';
import { AboutUsUpdateSchema, ContactUsUpdateSchema } from '../schemas/site-content.schema';
import { FaqCreateSchema, FaqUpdateSchema, FaqStatusUpdateSchema } from '../schemas/faq.schema';
import { BlogCategoryCreateSchema, BlogCategoryUpdateSchema } from '../schemas/blog-category.schema';
import { WebsitePageUpdateSchema } from '../schemas/website-page.schema';
import {
  HowItWorksContentUpdateSchema,
  HowItWorksStepCreateSchema,
  HowItWorksStepUpdateSchema,
  HowItWorksStepReorderSchema,
} from '../schemas/how-it-works.schema';
import {
  CareersPageContentUpdateSchema,
  CareersJobListingCreateSchema,
  CareersJobListingUpdateSchema,
  CareersJobListingStatusUpdateSchema,
} from '../schemas/careers.schema';
import { SocialMediaLinkCreateSchema, SocialMediaLinkUpdateSchema } from '../schemas/social-media.schema';
import {
  PopularTagCreateSchema,
  PopularTagUpdateSchema,
  PopularTagStatusUpdateSchema,
  PopularTagMapSchema,
} from '../schemas/popular-tag.schema';
import { ProductCreateSchema, ProductUpdateSchema, ProductStatusUpdateSchema } from '../schemas/product.schema';
import { CatalogDealQuerySchema, CatalogDealFacetQuerySchema, CatalogProductQuerySchema, CatalogProductFacetQuerySchema, CatalogTherapistQuerySchema, CatalogTherapistFacetQuerySchema, CatalogVendorQuerySchema } from '../schemas/catalog.schema';
import { GeoAutocompleteQuerySchema, GeoPlaceParamsSchema, GeoPlaceQuerySchema, GeoReverseQuerySchema } from '../schemas/geo.schema';
import { CartAddItemSchema, CartUpdateItemSchema } from '../schemas/cart.schema';
import { WishlistAddItemSchema } from '../schemas/wishlist.schema';
import { OrderCheckoutSchema, OrderCustomerCancelSchema, OrderStatusUpdateSchema } from '../schemas/order.schema';
import { VerifyPaymentSchema, OrderBatchSchema, VerifyBatchPaymentSchema } from '../schemas/payment.schema';
import { NotificationListQuerySchema } from '../schemas/notification.schema';
import { DashboardStatsResponseSchema } from '../schemas/dashboard.schema';
import { MediaReorderSchema } from '../schemas/media.schema';
import {
  HomeHeroReorderSchema,
  HomeHeroSlideCreateSchema,
  HomeHeroSlideUpdateSchema,
  PublicHomeHeroQuerySchema,
  StateItemSearchQuerySchema,
} from '../schemas/home-hero.schema';
import { PromotionCreateSchema, PromotionUpdateSchema, PublicBannerQuerySchema } from '../schemas/promotion.schema';
import { ReportFiltersQuerySchema, TopListQuerySchema, TopVendorsQuerySchema } from '../schemas/reports.schema';
import {
  FinanceSettingsUpdateSchema,
  VendorCommissionRateUpdateSchema,
  CustomerPaymentsQuerySchema,
  MemberSettlementsQuerySchema,
  RecordPayoutSchema,
} from '../schemas/settlement.schema';
import { VoucherVerifySchema, VoucherShipSchema } from '../schemas/voucher.schema';
import { DisputeCreateSchema, DisputeListQuerySchema, DisputeResolveSchema } from '../schemas/dispute.schema';
import { RefundCreateSchema } from '../schemas/refund.schema';

export function buildOpenApiDocument() {
  const registry = new OpenAPIRegistry();

  registry.registerComponent('securitySchemes', 'bearerAuth', {
    type: 'http',
    scheme: 'bearer',
    bearerFormat: 'JWT',
  });
  registry.registerComponent('securitySchemes', 'refreshCookie', {
    type: 'apiKey',
    in: 'cookie',
    name: 'msd_refresh_token',
  });
  registry.registerComponent('securitySchemes', 'csrfHeader', {
    type: 'apiKey',
    in: 'header',
    name: 'X-CSRF-Token',
  });
  const bearer = [{ bearerAuth: [] }];
  const cookieAuth = [{ refreshCookie: [], csrfHeader: [] }];
  const errorResponse = { description: 'Error', content: { 'application/json': { schema: ErrorObjectSchema } } };
  const successEnvelope = (schema: z.ZodTypeAny) => z.object({ data: schema, error: z.null() });

  // ─── Auth ──────────────────────────────────────────────────────────────────

  registry.registerPath({
    method: 'post',
    path: '/auth/otp/request',
    summary: 'Request an OTP for phone/email login',
    tags: ['Auth'],
    request: { body: { content: { 'application/json': { schema: OtpRequestSchema } } } },
    responses: {
      200: { description: 'OTP sent (or silently no-op for an unknown identifier)' },
      429: errorResponse,
      422: errorResponse,
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/auth/otp/verify',
    summary: 'Verify an OTP and receive an access token; the refresh token is an HttpOnly cookie',
    tags: ['Auth'],
    request: { body: { content: { 'application/json': { schema: OtpVerifySchema } } } },
    responses: {
      200: {
        description: 'Authenticated',
        content: { 'application/json': { schema: successEnvelope(AuthTokensResponseSchema) } },
      },
      401: errorResponse,
      429: errorResponse,
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/auth/google',
    summary: 'Redirect to Google OAuth consent screen',
    tags: ['Auth'],
    responses: { 302: { description: 'Redirect to Google' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/auth/google/callback',
    summary: 'Google OAuth callback — issues an access token and HttpOnly refresh cookie',
    tags: ['Auth'],
    responses: {
      200: {
        description: 'Authenticated',
        content: { 'application/json': { schema: successEnvelope(AuthTokensResponseSchema) } },
      },
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/auth/google/mobile',
    summary: 'Native app Google sign-in: verify a Google ID token and return tokens in the body (no cookies)',
    tags: ['Auth'],
    request: { body: { content: { 'application/json': { schema: GoogleMobileLoginSchema } } } },
    responses: {
      200: {
        description: 'Authenticated; the refresh token is in the body for secure storage on the device',
        content: { 'application/json': { schema: successEnvelope(MobileAuthTokensResponseSchema) } },
      },
      401: errorResponse,
      403: errorResponse,
      422: errorResponse,
      429: errorResponse,
      503: errorResponse,
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/auth/csrf',
    summary: 'Get a CSRF token for cookie-authenticated auth requests',
    tags: ['Auth'],
    responses: {
      200: {
        description: 'CSRF token',
        content: { 'application/json': { schema: successEnvelope(CsrfTokenResponseSchema) } },
      },
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/auth/refresh',
    summary: 'Rotate the refresh token and issue a new access token. Web: HttpOnly cookie + CSRF header. Native app: refresh token in the body, and the rotated one comes back in the body',
    tags: ['Auth'],
    security: cookieAuth,
    request: { body: { required: false, content: { 'application/json': { schema: RefreshTokenBodySchema } } } },
    responses: {
      200: {
        description: 'Rotated',
        content: {
          'application/json': {
            schema: successEnvelope(z.object({ accessToken: z.string(), refreshToken: z.string().optional() })),
          },
        },
      },
      401: errorResponse,
      403: errorResponse,
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/auth/logout',
    summary: 'Revoke the current refresh session and clear auth cookies',
    tags: ['Auth'],
    security: cookieAuth,
    responses: {
      200: {
        description: 'Logged out',
        content: { 'application/json': { schema: successEnvelope(z.object({ message: z.string() })) } },
      },
    },
  });

  registry.registerPath({
    method: 'post',
    path: '/auth/logout-all',
    summary: 'Revoke every refresh session for the caller',
    tags: ['Auth'],
    security: bearer,
    responses: { 200: { description: 'All sessions revoked' } },
  });

  // ─── RBAC: bootstrap ─────────────────────────────────────────────────────────

  registry.registerPath({
    method: 'get',
    path: '/rbac/bootstrap',
    summary: 'Roles, permissions, menu, and dashboard widgets for the caller',
    tags: ['RBAC'],
    security: bearer,
    responses: { 200: { description: 'Bootstrap payload' } },
  });

  // ─── RBAC: roles ─────────────────────────────────────────────────────────────

  registry.registerPath({
    method: 'get',
    path: '/rbac/roles',
    summary: 'List roles',
    tags: ['RBAC - Roles'],
    security: bearer,
    responses: { 200: { description: 'Roles' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/rbac/roles',
    summary: 'Create a role (locked: the seven roles are fixed, R1)',
    tags: ['RBAC - Roles'],
    security: bearer,
    responses: { 403: { description: 'ROLE_MANAGEMENT_LOCKED, or FORBIDDEN without rbac.roles:create' } },
  });

  registry.registerPath({
    method: 'patch',
    path: '/rbac/roles/{id}',
    summary: 'Update a role',
    tags: ['RBAC - Roles'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: RoleUpdateSchema } } },
    },
    responses: { 200: { description: 'Updated' }, 403: errorResponse, 404: errorResponse },
  });

  registry.registerPath({
    method: 'delete',
    path: '/rbac/roles/{id}',
    summary: 'Delete a role (locked: the seven roles are fixed, R1)',
    tags: ['RBAC - Roles'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 403: { description: 'ROLE_MANAGEMENT_LOCKED, or FORBIDDEN without rbac.roles:delete' } },
  });

  registry.registerPath({
    method: 'post',
    path: '/rbac/roles/{id}/clone',
    summary: 'Clone a role (locked: the seven roles are fixed, R1)',
    tags: ['RBAC - Roles'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 403: { description: 'ROLE_MANAGEMENT_LOCKED, or FORBIDDEN without rbac.roles:create' } },
  });

  registry.registerPath({
    method: 'patch',
    path: '/rbac/roles/{id}/status',
    summary: 'Activate/deactivate a role',
    tags: ['RBAC - Roles'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: RoleStatusUpdateSchema } } },
    },
    responses: { 200: { description: 'Updated' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/rbac/permissions/catalog',
    summary: 'Full menu x action permission matrix',
    tags: ['RBAC - Roles'],
    security: bearer,
    responses: { 200: { description: 'Catalog' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/rbac/roles/{id}/permissions',
    summary: "The role's currently granted permission ids (for pre-checking a permission editor)",
    tags: ['RBAC - Roles'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: {
      200: {
        description: 'Granted permission ids',
        content: { 'application/json': { schema: RolePermissionsResponseSchema } },
      },
      403: errorResponse,
      404: errorResponse,
    },
  });

  registry.registerPath({
    method: 'put',
    path: '/rbac/roles/{id}/permissions',
    summary: 'Replace the permission set for a role',
    tags: ['RBAC - Roles'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: RolePermissionsUpdateSchema } } },
    },
    responses: { 200: { description: 'Updated' } },
  });

  registry.registerPath({
    method: 'put',
    path: '/rbac/roles/{id}/widgets',
    summary: 'Replace the dashboard widget set for a role',
    tags: ['RBAC - Roles'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: RoleWidgetsUpdateSchema } } },
    },
    responses: { 200: { description: 'Updated' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/rbac/dashboard-widgets',
    summary: 'List the dashboard widget catalog',
    tags: ['RBAC - Dashboard Widgets'],
    security: bearer,
    responses: { 200: { description: 'Widgets' } },
  });

  registry.registerPath({
    method: 'post',
    path: '/rbac/dashboard-widgets',
    summary: 'Create a dashboard widget catalog entry',
    tags: ['RBAC - Dashboard Widgets'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: DashboardWidgetCreateSchema } } } },
    responses: { 201: { description: 'Created' } },
  });

  // ─── RBAC: users ─────────────────────────────────────────────────────────────

  registry.registerPath({
    method: 'get',
    path: '/rbac/users',
    summary: 'List users (paginated)',
    tags: ['RBAC - Users'],
    security: bearer,
    responses: { 200: { description: 'Users' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/rbac/users/summary',
    summary: 'User counts by account status (total, active, inactive, blocked) for the User Management summary',
    tags: ['RBAC - Users'],
    security: bearer,
    responses: { 200: { description: 'Counts' } },
  });

  registry.registerPath({
    method: 'post',
    path: '/rbac/users',
    summary: 'Create a user',
    tags: ['RBAC - Users'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: UserCreateSchema } } } },
    responses: { 201: { description: 'Created' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/rbac/users/me',
    summary: "The caller's own user row + roles — every authenticated user, no rbac.users:* permission needed",
    tags: ['RBAC - Users'],
    security: bearer,
    responses: { 200: { description: 'The caller\'s own user' } },
  });

  registry.registerPath({
    method: 'patch',
    path: '/rbac/users/me',
    summary: "Update the caller's own name/email/phone — role can never be changed through this route, for any caller",
    tags: ['RBAC - Users'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: UserUpdateSchema } } } },
    responses: { 200: { description: 'Updated' } },
  });

  registry.registerPath({
    method: 'put',
    path: '/rbac/users/me/address',
    summary: "Save the caller's own delivery address (item 2.2): state and city from the India list; checkout pre-fills it",
    tags: ['RBAC - Users'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: MyAddressSchema } } } },
    responses: { 200: { description: 'The caller with the saved address' }, 422: { description: 'Invalid address' } },
  });

  registry.registerPath({
    method: 'patch',
    path: '/rbac/users/{id}',
    summary: 'Update a user',
    tags: ['RBAC - Users'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: UserUpdateSchema } } },
    },
    responses: { 200: { description: 'Updated' } },
  });

  registry.registerPath({
    method: 'delete',
    path: '/rbac/users/{id}',
    summary: 'Soft-delete a user',
    tags: ['RBAC - Users'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Deleted' } },
  });

  registry.registerPath({
    method: 'patch',
    path: '/rbac/users/{id}/status',
    summary: 'Change a user status',
    tags: ['RBAC - Users'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: UserStatusUpdateSchema } } },
    },
    responses: { 200: { description: 'Updated' } },
  });

  registry.registerPath({
    method: 'post',
    path: '/rbac/users/{id}/roles/{roleId}',
    summary: 'Assign a role to a user',
    tags: ['RBAC - Users'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid(), roleId: z.string().uuid() }) },
    responses: { 200: { description: 'Assigned' } },
  });

  registry.registerPath({
    method: 'delete',
    path: '/rbac/users/{id}/roles/{roleId}',
    summary: 'Unassign a role from a user',
    tags: ['RBAC - Users'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid(), roleId: z.string().uuid() }) },
    responses: { 200: { description: 'Unassigned' } },
  });

  registry.registerPath({
    method: 'post',
    path: '/rbac/users/{id}/sessions/revoke-all',
    summary: 'Revoke every refresh session for a user',
    tags: ['RBAC - Users'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Revoked' } },
  });

  registry.registerPath({
    method: 'post',
    path: '/rbac/users/{id}/otp/reset',
    summary: 'Invalidate pending OTP challenges for a user',
    tags: ['RBAC - Users'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Reset' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/rbac/users/{id}/login-history',
    summary: 'Paginated login history for a user',
    tags: ['RBAC - Users'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Login history' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/rbac/users/{id}/sessions',
    summary: 'Active/expired device sessions for a user',
    tags: ['RBAC - Users'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Sessions' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/rbac/audit-logs',
    summary: 'Audit log, optionally filtered by targetUserId',
    tags: ['RBAC - Audit'],
    security: bearer,
    request: { query: z.object({ targetUserId: z.string().uuid().optional() }) },
    responses: { 200: { description: 'Audit log entries' } },
  });

  registry.registerPath({
    method: 'post',
    path: '/rbac/impersonate',
    summary: 'Issue a short-lived "Login As" preview token for another user',
    tags: ['RBAC - Users'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: ImpersonateRequestSchema } } } },
    responses: { 200: { description: 'Preview token issued' }, 403: errorResponse },
  });

  // ─── Vendors / Branches / Deals ───────────────────────────────────────────────

  registry.registerPath({
    method: 'get',
    path: '/vendors/categories',
    summary: 'List categories/subcategories (reference data for the Deal form)',
    tags: ['Vendors'],
    security: bearer,
    responses: { 200: { description: 'Categories' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/vendors/branches',
    summary: 'Cross-vendor branch list for the sidebar Branches page (admin, gated on members:view)',
    tags: ['Vendors - Admin'],
    security: bearer,
    responses: { 200: { description: 'Branches' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/vendors/deals',
    summary: 'Cross-vendor deal list for the sidebar Deals page (admin, gated on members:view)',
    tags: ['Vendors - Admin'],
    security: bearer,
    responses: { 200: { description: 'Deals' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/vendors/users/search',
    summary: "Existing-user typeahead for linking a Vendor's owner (admin, gated on members:create)",
    tags: ['Vendors - Admin'],
    security: bearer,
    request: { query: z.object({ q: z.string().optional(), page: z.coerce.number().optional(), pageSize: z.coerce.number().optional() }) },
    responses: { 200: { description: 'Users' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/vendors/users/lookup',
    summary: 'Owner-identity preview for "Add Vendor" (admin, gated on members:create) — UX only',
    tags: ['Vendors - Admin'],
    security: bearer,
    request: { query: z.object({ email: z.string().optional(), mobile: z.string().optional() }) },
    responses: { 200: { description: 'Match preview' }, 403: errorResponse, 409: errorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/vendors/public/register',
    summary: 'Closed: staff create every member, so this always refuses with 403 and a contact-our-team message',
    tags: ['Vendors - Public'],
    responses: { 403: errorResponse, 429: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/vendors/me',
    summary: "The caller's own vendor profile (self-service)",
    tags: ['Vendors - Self-service'],
    security: bearer,
    responses: { 200: { description: 'Vendor' }, 404: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/vendors/me',
    summary: "Update the caller's own vendor profile",
    tags: ['Vendors - Self-service'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: VendorSelfUpdateSchema } } } },
    responses: { 200: { description: 'Updated' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/vendors/me/branches',
    summary: "The caller's own branches",
    tags: ['Vendors - Self-service'],
    security: bearer,
    responses: { 200: { description: 'Branches' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/vendors/me/customers',
    summary: 'The caller\'s own customers: name, city, order count, last order date; phone and email only with an open (CONFIRMED) order (D19)',
    tags: ['Vendors - Self-service'],
    security: bearer,
    request: { query: PaginationQuerySchema },
    responses: { 200: { description: 'Customers' } },
  });

  registry.registerPath({
    method: 'post',
    path: '/vendors/me/branches',
    summary: 'Create a branch for the caller\'s own vendor',
    tags: ['Vendors - Self-service'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: BranchCreateSchema } } } },
    responses: { 201: { description: 'Created' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/vendors/me/branches/{branchId}/therapists',
    summary: "Therapists for one of the caller's own branches",
    tags: ['Vendors - Self-service'],
    security: bearer,
    request: { params: z.object({ branchId: z.string().uuid() }) },
    responses: { 200: { description: 'Therapists' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/vendors/me/branches/{branchId}/therapists',
    summary: "Create a therapist on one of the caller's own branches",
    tags: ['Vendors - Self-service'],
    security: bearer,
    request: {
      params: z.object({ branchId: z.string().uuid() }),
      body: { content: { 'application/json': { schema: TherapistCreateSchema } } },
    },
    responses: { 201: { description: 'Created' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/vendors/me/therapists/{therapistId}',
    summary: "Update one of the caller's own therapists",
    tags: ['Vendors - Self-service'],
    security: bearer,
    request: {
      params: z.object({ therapistId: z.string().uuid() }),
      body: { content: { 'application/json': { schema: TherapistUpdateSchema } } },
    },
    responses: { 200: { description: 'Updated' }, 403: errorResponse, 404: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/vendors/me/therapists/{therapistId}/status',
    summary: "Activate/deactivate one of the caller's own therapists (no delete — historical CartItem/OrderItem rows may reference it)",
    tags: ['Vendors - Self-service'],
    security: bearer,
    request: {
      params: z.object({ therapistId: z.string().uuid() }),
      body: { content: { 'application/json': { schema: TherapistStatusUpdateSchema } } },
    },
    responses: { 200: { description: 'Updated' }, 403: errorResponse, 404: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/vendors/me/therapists/{therapistId}/packages',
    summary: "Per-therapist priced packages for one of the caller's own therapists",
    tags: ['Vendors - Self-service'],
    security: bearer,
    request: { params: z.object({ therapistId: z.string().uuid() }) },
    responses: { 200: { description: 'Packages' }, 403: errorResponse, 404: errorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/vendors/me/therapists/{therapistId}/packages',
    summary: "Add a duration/price package to a therapist's own menu (independent of any Deal)",
    tags: ['Vendors - Self-service'],
    security: bearer,
    request: {
      params: z.object({ therapistId: z.string().uuid() }),
      body: { content: { 'application/json': { schema: TherapistPackageCreateSchema } } },
    },
    responses: { 201: { description: 'Created' }, 403: errorResponse, 404: errorResponse, 409: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/vendors/me/therapists/{therapistId}/packages/{packageId}',
    summary: "Update one of a therapist's packages",
    tags: ['Vendors - Self-service'],
    security: bearer,
    request: {
      params: z.object({ therapistId: z.string().uuid(), packageId: z.string().uuid() }),
      body: { content: { 'application/json': { schema: TherapistPackageUpdateSchema } } },
    },
    responses: { 200: { description: 'Updated' }, 403: errorResponse, 404: errorResponse },
  });

  registry.registerPath({
    method: 'delete',
    path: '/vendors/me/therapists/{therapistId}/packages/{packageId}',
    summary: "Delete one of a therapist's packages",
    tags: ['Vendors - Self-service'],
    security: bearer,
    request: { params: z.object({ therapistId: z.string().uuid(), packageId: z.string().uuid() }) },
    responses: { 200: { description: 'Deleted' }, 403: errorResponse, 404: errorResponse },
  });

  // ─── Media routes (Deal/Product/Therapist images+video — one shared upload system, see
  // media.service.ts's doc comment) — generated per entity rather than hand-duplicated 3x,
  // since all 6 routes' shapes are identical modulo the base path and OpenAPI tag. Every path is
  // still individually registered, exactly as every other route in this file is. ────────────
  const mediaFileBody = {
    content: {
      'multipart/form-data': {
        schema: z.object({ file: z.any().openapi({ type: 'string', format: 'binary' }) }),
      },
    },
  };
  const mediaEntities: Array<{ base: string; params: z.ZodRawShape; tag: string; label: string }> = [
    {
      base: '/vendors/me/therapists/{therapistId}',
      params: { therapistId: z.string().uuid() },
      tag: 'Vendors - Self-service',
      label: 'therapist',
    },
    {
      base: '/vendors/me/products/{productId}',
      params: { productId: z.string().uuid() },
      tag: 'Vendors - Self-service',
      label: 'product',
    },
  ];
  for (const entity of mediaEntities) {
    const paramsSchema = z.object(entity.params);
    registry.registerPath({
      method: 'post',
      path: `${entity.base}/images`,
      summary: `Upload an image for a ${entity.label} (JPG/PNG/WEBP, 30KB–80KB)`,
      tags: [entity.tag],
      security: bearer,
      request: { params: paramsSchema, body: mediaFileBody },
      responses: { 201: { description: 'Created' }, 403: errorResponse, 404: errorResponse, 422: errorResponse },
    });
    registry.registerPath({
      method: 'delete',
      path: `${entity.base}/images/{imageId}`,
      summary: `Delete a ${entity.label} image`,
      tags: [entity.tag],
      security: bearer,
      request: { params: paramsSchema.extend({ imageId: z.string().uuid() }) },
      responses: { 200: { description: 'Deleted' }, 403: errorResponse, 404: errorResponse },
    });
    registry.registerPath({
      method: 'patch',
      path: `${entity.base}/images/reorder`,
      summary: `Reorder a ${entity.label}'s images`,
      tags: [entity.tag],
      security: bearer,
      request: { params: paramsSchema, body: { content: { 'application/json': { schema: MediaReorderSchema } } } },
      responses: { 200: { description: 'Reordered' }, 403: errorResponse, 404: errorResponse, 422: errorResponse },
    });
    registry.registerPath({
      method: 'patch',
      path: `${entity.base}/images/{imageId}/primary`,
      summary: `Set a ${entity.label}'s primary image`,
      tags: [entity.tag],
      security: bearer,
      request: { params: paramsSchema.extend({ imageId: z.string().uuid() }) },
      responses: { 200: { description: 'Updated' }, 403: errorResponse, 404: errorResponse },
    });
    registry.registerPath({
      method: 'post',
      path: `${entity.base}/video`,
      summary: `Upload/replace a ${entity.label}'s single video (MP4/WEBM/MOV, ≤1MB)`,
      tags: [entity.tag],
      security: bearer,
      request: { params: paramsSchema, body: mediaFileBody },
      responses: { 201: { description: 'Created' }, 403: errorResponse, 404: errorResponse, 422: errorResponse },
    });
    registry.registerPath({
      method: 'delete',
      path: `${entity.base}/video`,
      summary: `Delete a ${entity.label}'s video`,
      tags: [entity.tag],
      security: bearer,
      request: { params: paramsSchema },
      responses: { 200: { description: 'Deleted' }, 403: errorResponse, 404: errorResponse },
    });
  }

  registry.registerPath({
    method: 'post',
    path: '/vendors/public/register',
    summary: 'Submit a public business membership application without creating an account',
    tags: ['Vendors - Public'],
    request: { body: { content: { 'application/json': { schema: VendorApplicationCreateSchema } } } },
    responses: {
      201: {
        description: 'Application received',
        content: { 'application/json': { schema: z.object({ data: z.object({ id: z.string(), status: z.string(), message: z.string(), createdAt: z.string() }) }) } },
      },
      422: errorResponse,
      429: errorResponse,
      500: errorResponse,
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/vendors',
    deprecated: true,
    summary: 'List vendors (admin)',
    tags: ['Vendors - Admin'],
    security: bearer,
    responses: { 200: { description: 'Vendors' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/vendors',
    deprecated: true,
    summary: 'Create a vendor (admin)',
    tags: ['Vendors - Admin'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: VendorCreateSchema } } } },
    responses: { 201: { description: 'Created' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/vendors/{id}',
    deprecated: true,
    summary: 'Get any vendor by id (admin)',
    tags: ['Vendors - Admin'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Vendor' }, 404: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/vendors/{id}',
    deprecated: true,
    summary: 'Update any vendor (admin)',
    tags: ['Vendors - Admin'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: VendorUpdateSchema } } },
    },
    responses: { 200: { description: 'Updated' } },
  });

  registry.registerPath({
    method: 'patch',
    path: '/vendors/{id}/status',
    deprecated: true,
    summary: 'Change a member status to ACTIVE, INACTIVE or SUSPENDED with a reason (old alias)',
    tags: ['Vendors - Admin'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: MemberStatusChangeSchema } } },
    },
    responses: { 200: { description: 'Updated' }, 403: errorResponse, 404: errorResponse, 409: errorResponse, 422: errorResponse },
  });

  registry.registerPath({
    method: 'delete',
    path: '/vendors/{id}',
    deprecated: true,
    summary: 'Delete a SUSPENDED member, or archive it when order history exists (old alias, Super Admin only)',
    tags: ['Vendors - Admin'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: MemberDeleteSchema } } },
    },
    responses: { 200: { description: 'Deleted or archived' }, 403: errorResponse, 404: errorResponse, 409: errorResponse, 422: errorResponse },
  });

  // Members (replaces the /vendors admin aliases above, which stay for one release)
  registry.registerPath({
    method: 'get',
    path: '/members',
    summary: 'List members. Filters: status, documents=incomplete, reviewFlag=true. Sort: sort=businessName|status|documentsDueAt, dir=asc|desc.',
    tags: ['Members - Admin'],
    security: bearer,
    request: { query: MemberListQuerySchema },
    responses: { 200: { description: 'Members' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/members',
    summary: 'Create a member (short form). Status starts ACTIVE.',
    tags: ['Members - Admin'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: MemberCreateSchema } } } },
    responses: { 201: { description: 'Created' }, 403: errorResponse, 409: errorResponse, 422: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/members/{id}',
    summary: 'Get a member by id, with liveCounts, customerCount and orderCount (P10-49)',
    tags: ['Members - Admin'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Member' }, 403: errorResponse, 404: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/members/{id}',
    summary: 'Update a member profile',
    tags: ['Members - Admin'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: VendorUpdateSchema } } },
    },
    responses: { 200: { description: 'Updated' }, 403: errorResponse, 404: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/members/{id}/status',
    summary: 'Make a member Inactive, Suspended or Active again. Reason 10 to 500 characters.',
    tags: ['Members - Admin'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: MemberStatusChangeSchema } } },
    },
    responses: { 200: { description: 'Updated' }, 403: errorResponse, 404: errorResponse, 409: errorResponse, 422: errorResponse },
  });

  registry.registerPath({
    method: 'delete',
    path: '/members/{id}',
    summary: 'Delete a suspended member (Super Admin). Archives when orders exist.',
    tags: ['Members - Admin'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: MemberDeleteSchema } } },
    },
    responses: { 200: { description: 'DELETED or ARCHIVED' }, 403: errorResponse, 404: errorResponse, 409: errorResponse, 422: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/members/{id}/status-history',
    summary: 'Status changes with who and why',
    tags: ['Members - Admin'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'History' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/members/{id}/activity',
    summary: 'Merged status, document, reminder and review-flag activity, newest first',
    tags: ['Members - Admin'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Activity' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/members/{id}/documents/reminders',
    summary: 'Remind now: email and SMS the member the documents still needed. Once per 24 hours per member.',
    tags: ['Members - Admin'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: {
      201: { description: 'Delivery result per channel: emailStatus, smsStatus (SENT, FAILED or null), sentAt' },
      403: errorResponse,
      404: errorResponse,
      409: { ...errorResponse, description: 'Member not active or inactive, documents complete, or no contact on record' },
      429: { ...errorResponse, description: 'A manual reminder already went out in the last 24 hours' },
    },
  });

  registry.registerPath({
    method: 'get',
    path: '/members/{id}/documents',
    summary: 'Document checklist. File keys only for roles that can edit or approve.',
    tags: ['Members - Admin'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Documents' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/members/{id}/documents/{documentType}',
    summary: 'Upload a document on behalf of the member (multipart: file, optional number)',
    tags: ['Members - Admin'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid(), documentType: z.enum(['GST', 'PAN', 'AADHAAR']) }),
    },
    responses: { 201: { description: 'Uploaded' }, 403: errorResponse, 422: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/members/{id}/documents/{documentType}/review',
    summary: 'Approve or reject a submitted document',
    tags: ['Members - Admin'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid(), documentType: z.enum(['GST', 'PAN', 'AADHAAR']) }),
      body: { content: { 'application/json': { schema: MemberDocumentReviewSchema } } },
    },
    responses: { 200: { description: 'Reviewed' }, 403: errorResponse, 409: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/vendors/{vendorId}/branches',
    summary: "A vendor's branches (admin)",
    tags: ['Vendors - Admin'],
    security: bearer,
    request: { params: z.object({ vendorId: z.string().uuid() }) },
    responses: { 200: { description: 'Branches' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/vendors/{vendorId}/therapists',
    summary: "All of a vendor's therapists, active and inactive, across every branch (admin, read-only)",
    tags: ['Vendors - Admin'],
    security: bearer,
    request: { params: z.object({ vendorId: z.string().uuid() }) },
    responses: { 200: { description: 'Therapists' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/vendors/{vendorId}/customers',
    summary: "A member's customers with city and full contact details (staff, read-only, D12)",
    tags: ['Vendors - Admin'],
    security: bearer,
    request: { params: z.object({ vendorId: z.string().uuid() }), query: PaginationQuerySchema },
    responses: { 200: { description: 'Customers' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/vendors/{vendorId}/branches',
    summary: 'Create a branch for a vendor (admin)',
    tags: ['Vendors - Admin'],
    security: bearer,
    request: {
      params: z.object({ vendorId: z.string().uuid() }),
      body: { content: { 'application/json': { schema: BranchCreateSchema } } },
    },
    responses: { 201: { description: 'Created' } },
  });

  registry.registerPath({
    method: 'patch',
    path: '/vendors/{vendorId}/branches/{branchId}',
    summary: 'Update a branch (admin)',
    tags: ['Vendors - Admin'],
    security: bearer,
    request: {
      params: z.object({ vendorId: z.string().uuid(), branchId: z.string().uuid() }),
      body: { content: { 'application/json': { schema: BranchUpdateSchema } } },
    },
    responses: { 200: { description: 'Updated' } },
  });

  registry.registerPath({
    method: 'patch',
    path: '/vendors/{vendorId}/branches/{branchId}/status',
    summary: 'Activate/deactivate a branch (admin)',
    tags: ['Vendors - Admin'],
    security: bearer,
    request: {
      params: z.object({ vendorId: z.string().uuid(), branchId: z.string().uuid() }),
      body: { content: { 'application/json': { schema: BranchStatusUpdateSchema } } },
    },
    responses: { 200: { description: 'Updated' } },
  });

  // ─── Deals (docs/msd/API.md §2.1, §2.2): the same routes for the member (`/vendors/me`,
  // `members:custom`) and staff (`/vendors/{vendorId}`, `vendors.deals:<action>`) ──────────────
  const dealSurfaces: Array<{ prefix: string; params: z.ZodRawShape; tag: string; staff: boolean }> = [
    { prefix: '/vendors/me', params: {}, tag: 'Vendors - Self-service', staff: false },
    { prefix: '/vendors/{vendorId}', params: { vendorId: z.string().uuid() }, tag: 'Vendors - Admin', staff: true },
  ];
  const dealMediaBody = {
    content: { 'multipart/form-data': { schema: z.object({ file: z.any().openapi({ type: 'string', format: 'binary' }) }) } },
  };
  for (const surface of dealSurfaces) {
    const base = z.object(surface.params);
    const branch = base.extend({ branchId: z.string().uuid() });
    const deal = branch.extend({ dealId: z.string().uuid() });
    const dealPath = `${surface.prefix}/branches/{branchId}/deals/{dealId}`;
    const json = <T extends z.ZodTypeAny>(schema: T) => ({ content: { 'application/json': { schema } } });
    const paths: Array<{ method: 'get' | 'post' | 'patch' | 'delete'; path: string; summary: string; params: z.ZodObject<z.ZodRawShape>; body?: ReturnType<typeof json> | typeof dealMediaBody; ok?: number }> = [
      { method: 'get', path: `${surface.prefix}/deals`, summary: "All of the member's deals, every branch and status", params: base },
      { method: 'get', path: `${surface.prefix}/branches/{branchId}/deals`, summary: "A branch's deals", params: branch },
      { method: 'post', path: `${surface.prefix}/branches/{branchId}/deals`, summary: 'Create a deal (starts as Draft; slug generated when empty)', params: branch, body: json(DealCreateSchema), ok: 201 },
      { method: 'get', path: dealPath, summary: 'One deal with packages, FAQs, therapists and media', params: deal },
      { method: 'patch', path: dealPath, summary: 'Update a deal (packages have their own routes)', params: deal, body: json(DealUpdateSchema) },
      { method: 'patch', path: `${dealPath}/status`, summary: 'Draft, Active or Inactive; Active needs an image and an active package (422 DEAL_NOT_READY)', params: deal, body: json(DealStatusUpdateSchema) },
      { method: 'post', path: `${dealPath}/copy`, summary: 'Copy to another branch of the same member as Draft', params: deal, body: json(DealCopySchema), ok: 201 },
      { method: 'post', path: `${dealPath}/packages`, summary: 'Add a package card', params: deal, body: json(DealPackageCreateSchema), ok: 201 },
      { method: 'patch', path: `${dealPath}/packages/reorder`, summary: 'Reorder packages', params: deal, body: json(DealPackageReorderSchema) },
      { method: 'patch', path: `${dealPath}/packages/{packageId}`, summary: 'Edit a package (409 LAST_PACKAGE when deactivating the last active one)', params: deal.extend({ packageId: z.string().uuid() }), body: json(DealPackageUpdateSchema) },
      { method: 'delete', path: `${dealPath}/packages/{packageId}`, summary: 'Delete a package (409 when in a cart or order)', params: deal.extend({ packageId: z.string().uuid() }) },
      { method: 'post', path: `${dealPath}/images`, summary: 'Upload an image (up to 10 per deal)', params: deal, body: dealMediaBody, ok: 201 },
      { method: 'patch', path: `${dealPath}/images/reorder`, summary: 'Reorder images', params: deal, body: json(MediaReorderSchema) },
      { method: 'patch', path: `${dealPath}/images/{imageId}/primary`, summary: 'Set the cover image', params: deal.extend({ imageId: z.string().uuid() }) },
      { method: 'patch', path: `${dealPath}/images/{imageId}`, summary: 'Set the alt text of an image', params: deal.extend({ imageId: z.string().uuid() }), body: json(DealImageUpdateSchema) },
      { method: 'delete', path: `${dealPath}/images/{imageId}`, summary: 'Delete an image', params: deal.extend({ imageId: z.string().uuid() }) },
      { method: 'post', path: `${dealPath}/video`, summary: 'Upload or replace the video', params: deal, body: dealMediaBody, ok: 201 },
      { method: 'delete', path: `${dealPath}/video`, summary: 'Delete the video', params: deal },
      ...(surface.staff
        ? [{ method: 'delete' as const, path: dealPath, summary: 'Delete a deal: Super Admin only, 409 with orders or cart lines', params: deal }]
        : []),
    ];
    for (const op of paths) {
      registry.registerPath({
        method: op.method,
        path: op.path,
        summary: op.summary,
        tags: [surface.tag],
        security: bearer,
        request: { params: op.params, ...(op.body ? { body: op.body } : {}) },
        responses: { [op.ok ?? 200]: { description: 'OK' }, 403: errorResponse, 404: errorResponse, 409: errorResponse, 422: errorResponse },
      });
    }
  }

  // ─── Categories / Sub Categories ──────────────────────────────────────────────

  registry.registerPath({
    method: 'get',
    path: '/categories',
    summary: 'List categories/subcategories (?scope=top|sub, ?parentId=)',
    tags: ['Categories'],
    security: bearer,
    responses: { 200: { description: 'Categories' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/categories',
    summary: 'Create a category or subcategory (parentId set = subcategory)',
    tags: ['Categories'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: CategoryCreateSchema } } } },
    responses: { 201: { description: 'Created' }, 409: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/categories/{id}',
    summary: 'Get a category by id',
    tags: ['Categories'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Category' }, 404: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/categories/{id}',
    summary: 'Update a category',
    tags: ['Categories'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: CategoryUpdateSchema } } },
    },
    responses: { 200: { description: 'Updated' } },
  });

  registry.registerPath({
    method: 'patch',
    path: '/categories/{id}/status',
    summary: 'Activate/deactivate a category',
    tags: ['Categories'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: CategoryStatusUpdateSchema } } },
    },
    responses: { 200: { description: 'Updated' } },
  });

  registry.registerPath({
    method: 'delete',
    path: '/categories/{id}',
    summary: 'Delete a category (must have no subcategories or referencing deals)',
    tags: ['Categories'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Deleted' }, 409: errorResponse },
  });

  // ─── Popular Tags ─────────────────────────────────────────────────────────────

  registry.registerPath({
    method: 'get',
    path: '/popular-tags',
    summary: 'List popular tags',
    tags: ['Popular Tags'],
    security: bearer,
    responses: { 200: { description: 'Popular tags' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/popular-tags',
    summary: 'Create a popular tag',
    tags: ['Popular Tags'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: PopularTagCreateSchema } } } },
    responses: { 201: { description: 'Created' }, 409: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/popular-tags/{id}',
    summary: 'Get a popular tag by id',
    tags: ['Popular Tags'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Popular tag' }, 404: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/popular-tags/{id}',
    summary: 'Update a popular tag',
    tags: ['Popular Tags'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: PopularTagUpdateSchema } } },
    },
    responses: { 200: { description: 'Updated' } },
  });

  registry.registerPath({
    method: 'patch',
    path: '/popular-tags/{id}/status',
    summary: 'Activate/deactivate a popular tag (mappings are preserved either way)',
    tags: ['Popular Tags'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: PopularTagStatusUpdateSchema } } },
    },
    responses: { 200: { description: 'Updated' } },
  });

  registry.registerPath({
    method: 'delete',
    path: '/popular-tags/{id}',
    summary: 'Delete a popular tag (must have no mappings)',
    tags: ['Popular Tags'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Deleted' }, 409: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/popular-tags/{id}/mappings',
    summary: 'List a popular tag\'s current mappings across Category/Deal/Product/Therapist',
    tags: ['Popular Tags'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Mappings' }, 404: errorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/popular-tags/{id}/mappings',
    summary: 'Map a popular tag onto a Category/Deal/Product/Therapist',
    tags: ['Popular Tags'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: PopularTagMapSchema } } },
    },
    responses: { 201: { description: 'Mapped' }, 422: errorResponse },
  });

  registry.registerPath({
    method: 'delete',
    path: '/popular-tags/{id}/mappings/{targetType}/{targetId}',
    summary: 'Unmap a popular tag from a Category/Deal/Product/Therapist',
    tags: ['Popular Tags'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid(), targetType: z.enum(['category', 'deal', 'product', 'therapist']), targetId: z.string().uuid() }),
    },
    responses: { 200: { description: 'Unmapped' } },
  });

  // ─── Category media (shared upload system — image-only, no video; covers all 3 depth tiers
  // since Category/Subcategory/Type are all just Category rows) ────────────────────────────────

  registry.registerPath({
    method: 'post',
    path: '/categories/{id}/images',
    summary: 'Upload an image for a category/subcategory/type (JPG/PNG/WEBP, 30KB–80KB)',
    tags: ['Categories'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }), body: mediaFileBody },
    responses: { 201: { description: 'Created' }, 403: errorResponse, 404: errorResponse, 422: errorResponse },
  });

  registry.registerPath({
    method: 'delete',
    path: '/categories/{id}/images/{imageId}',
    summary: 'Delete a category image',
    tags: ['Categories'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid(), imageId: z.string().uuid() }) },
    responses: { 200: { description: 'Deleted' }, 403: errorResponse, 404: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/categories/{id}/images/reorder',
    summary: "Reorder a category's images",
    tags: ['Categories'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }), body: { content: { 'application/json': { schema: MediaReorderSchema } } } },
    responses: { 200: { description: 'Reordered' }, 403: errorResponse, 404: errorResponse, 422: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/categories/{id}/images/{imageId}/primary',
    summary: "Set a category's primary image",
    tags: ['Categories'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid(), imageId: z.string().uuid() }) },
    responses: { 200: { description: 'Updated' }, 403: errorResponse, 404: errorResponse },
  });

  // ─── Products (vendor-owned — superadmin read-only oversight here; create/update/delete are
  // vendor-scoped, self-service under /vendors/me/products, admin-on-behalf under
  // /vendors/{vendorId}/products, registered in the Vendors sections below) ───────────────────

  registry.registerPath({
    method: 'get',
    path: '/products',
    summary: 'Cross-vendor, read-only product oversight (?search=, ?vendorId=, ?categoryId=, ?subcategoryId=, ?status=active|inactive)',
    tags: ['Products'],
    security: bearer,
    responses: { 200: { description: 'Products' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/products/{id}',
    summary: 'Get a product by id (read-only oversight)',
    tags: ['Products'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Product' }, 404: errorResponse },
  });

  for (const [base, tag] of [
    ['/vendors/me/products', 'Vendors - Self-service'],
    ['/vendors/{vendorId}/products', 'Vendors - Admin'],
  ] as const) {
    const isSelf = base.includes('/me/');
    const listParams = isSelf ? undefined : z.object({ vendorId: z.string().uuid() });
    registry.registerPath({
      method: 'get',
      path: base,
      summary: isSelf ? "The caller's own products" : "A vendor's products (admin)",
      tags: [tag],
      security: bearer,
      request: listParams ? { params: listParams } : undefined,
      responses: { 200: { description: 'Products' }, 403: errorResponse },
    });
    registry.registerPath({
      method: 'post',
      path: base,
      summary: isSelf ? "Create a product for the caller's own vendor" : 'Create a product for a vendor (admin)',
      tags: [tag],
      security: bearer,
      request: {
        ...(listParams ? { params: listParams } : {}),
        body: { content: { 'application/json': { schema: ProductCreateSchema } } },
      },
      responses: { 201: { description: 'Created' }, 403: errorResponse, 409: errorResponse },
    });
    const itemParams = isSelf ? z.object({ productId: z.string().uuid() }) : z.object({ vendorId: z.string().uuid(), productId: z.string().uuid() });
    registry.registerPath({
      method: 'patch',
      path: `${base}/{productId}`,
      summary: 'Update a product',
      tags: [tag],
      security: bearer,
      request: { params: itemParams, body: { content: { 'application/json': { schema: ProductUpdateSchema } } } },
      responses: { 200: { description: 'Updated' }, 403: errorResponse, 404: errorResponse },
    });
    registry.registerPath({
      method: 'patch',
      path: `${base}/{productId}/status`,
      summary: 'Activate/deactivate a product',
      tags: [tag],
      security: bearer,
      request: { params: itemParams, body: { content: { 'application/json': { schema: ProductStatusUpdateSchema } } } },
      responses: { 200: { description: 'Updated' }, 403: errorResponse, 404: errorResponse },
    });
    registry.registerPath({
      method: 'delete',
      path: `${base}/{productId}`,
      summary: 'Delete a product',
      tags: [tag],
      security: bearer,
      request: { params: itemParams },
      responses: { 200: { description: 'Deleted' }, 403: errorResponse, 404: errorResponse },
    });
  }

  // ─── Public customer catalogue (no auth) ──────────────────────────────────────

  registry.registerPath({
    method: 'get',
    path: '/catalog/categories',
    summary: 'Public active category tree (top-level + children)',
    tags: ['Catalogue (public)'],
    responses: { 200: { description: 'Category tree' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/catalog/categories/{slug}',
    summary: 'Public active category by slug, with its active subcategories',
    tags: ['Catalogue (public)'],
    request: { params: z.object({ slug: z.string() }) },
    responses: { 200: { description: 'Category' }, 404: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/catalog/deals',
    summary:
      'Public deal listing — active/approved service deals with an active vendor+branch; ' +
      'sort=newest|discount (default newest), minPrice/maxPrice filter on salePrice, state/city narrow to matching branches',
    tags: ['Catalogue (public)'],
    request: { query: CatalogDealQuerySchema },
    responses: { 200: { description: 'Deals' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/catalog/deals/facets',
    summary:
      'Filter-panel facet counts for the deal list — same filters as GET /catalog/deals minus paging/sort; ' +
      'each facet (vendors, branches, distance, price) applies every OTHER active filter but ignores its own selection. ' +
      'Registered before /catalog/deals/{id} so "facets" is never parsed as a deal id.',
    tags: ['Catalogue (public)'],
    request: { query: CatalogDealFacetQuerySchema },
    responses: { 200: { description: 'Deal facets: { vendors[], branches[], distance[], price | null, tags[] }' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/catalog/deals/{id}',
    summary: 'A single public deal — 404s if not currently visible (inactive/unapproved/hidden vendor or branch)',
    tags: ['Catalogue (public)'],
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Deal' }, 404: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/catalog/products',
    summary:
      'Public product listing — Product is a fully independent catalog entity (no Deal wrapper); ' +
      'active products with an active vendor; sort=newest|discount (default newest), minPrice/maxPrice filter on price, ' +
      'categoryIds and tags (card tag) filters; each item carries its card `tag`',
    tags: ['Catalogue (public)'],
    request: { query: CatalogProductQuerySchema },
    responses: { 200: { description: 'Products' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/catalog/products/facets',
    summary:
      'Filter-panel counts for the product list — same filters as GET /catalog/products minus paging/sort; ' +
      'category, business, tag and price each ignore their own selection. Registered before /catalog/products/{id}.',
    tags: ['Catalogue (public)'],
    request: { query: CatalogProductFacetQuerySchema },
    responses: { 200: { description: 'Product facets: { categories[], vendors[], tags[], price | null }' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/catalog/products/{id}',
    summary: 'A single public product — 404s if not currently visible (inactive product or inactive vendor)',
    tags: ['Catalogue (public)'],
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Product' }, 404: errorResponse },
  });

  // ─── Home slider and CTA banners (docs/msd/PLANNING.md §6, §7) ─────────────────

  registry.registerPath({
    method: 'get',
    path: '/catalog/home-hero',
    summary: "Home hero slides (deals and products) for the visitor's state with 5+ eligible slides, else Global/Default",
    tags: ['Catalogue (public)'],
    request: { query: PublicHomeHeroQuerySchema },
    responses: { 200: { description: '{ state, slides: [{ id, type, deal?, product? }] }' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/catalog/banners',
    summary: "CTA banners for one slot: the visitor's state's active in-date banners, else Global/Default",
    tags: ['Catalogue (public)'],
    request: { query: PublicBannerQuerySchema },
    responses: { 200: { description: 'Banners' }, 422: errorResponse },
  });

  for (const base of ['/home-hero', '/promotions'] as const) {
    registry.registerPath({
      method: 'get',
      path: `${base}/search-items`,
      summary: 'Deals and products of a state (deal: branch state; product: any active member branch in the state)',
      tags: ['Masters'],
      security: bearer,
      request: { query: StateItemSearchQuerySchema },
      responses: { 200: { description: 'Items' }, 403: errorResponse, 422: errorResponse },
    });
  }

  registry.registerPath({
    method: 'post',
    path: '/home-hero/slides',
    summary: "Add a deal or product of the chosen state to that state's slider (masters.home-hero:create)",
    tags: ['Masters'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: HomeHeroSlideCreateSchema } } } },
    responses: { 201: { description: 'Slide' }, 409: errorResponse, 422: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/home-hero/overview',
    summary: 'One row per slider (Global first, then each state): status, eligible count, deals, products, last change',
    tags: ['Masters'],
    security: bearer,
    responses: { 200: { description: 'Sliders' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'put',
    path: '/home-hero/slides/order',
    summary: "Save a slider's whole order; slideIds must be exactly that slider's slides (masters.home-hero:edit)",
    tags: ['Masters'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: HomeHeroReorderSchema } } } },
    responses: { 200: { description: 'Saved' }, 422: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/home-hero/slides/{id}',
    summary: "Change a slide's sort order (masters.home-hero:edit)",
    tags: ['Masters'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: HomeHeroSlideUpdateSchema } } },
    },
    responses: { 200: { description: 'Slide' }, 404: errorResponse, 422: errorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/promotions',
    summary: 'Create a CTA banner: state, colour roles, slots, destination in that state (masters.promotions:create)',
    tags: ['Masters'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: PromotionCreateSchema } } } },
    responses: { 201: { description: 'Banner' }, 422: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/promotions/{id}',
    summary: 'Update a CTA banner; sending placements replaces its slots (masters.promotions:edit)',
    tags: ['Masters'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: PromotionUpdateSchema } } },
    },
    responses: { 200: { description: 'Banner' }, 404: errorResponse, 422: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/catalog/locations',
    summary:
      'Distinct {state, city} pairs from active branches — drives the public location picker; each entry ' +
      'also includes latitude/longitude: the average of that city\'s active branch coordinates, null when none have coordinates',
    tags: ['Catalogue (public)'],
    responses: { 200: { description: 'Locations' } },
  });

  // ─── Location (public): Google Places/Geocoding proxy (PLANNING.md §4, D40, ST-53) ─────────

  registry.registerPath({
    method: 'get',
    path: '/geo/autocomplete',
    summary: 'India-biased Google Place Autocomplete suggestions (biased toward latitude/longitude when given)',
    tags: ['Location (public)'],
    request: { query: GeoAutocompleteQuerySchema },
    responses: { 200: { description: 'Predictions' }, 422: errorResponse, 429: errorResponse, 502: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/geo/places/{placeId}',
    summary: 'Resolves a Google place id (from /geo/autocomplete) to its coordinates, city and state',
    tags: ['Location (public)'],
    request: { params: GeoPlaceParamsSchema, query: GeoPlaceQuerySchema },
    responses: { 200: { description: 'Place' }, 404: errorResponse, 422: errorResponse, 429: errorResponse, 502: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/geo/reverse',
    summary: 'Reverse-geocodes coordinates to a label, city and state; cached server-side by coordinates rounded to ~1km',
    tags: ['Location (public)'],
    request: { query: GeoReverseQuerySchema },
    responses: { 200: { description: 'Location' }, 404: errorResponse, 422: errorResponse, 429: errorResponse, 502: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/catalog/vendors/{slug}',
    summary: 'Public vendor storefront — 404s if not found or not ACTIVE; nests active branches (narrowable by ?state=/?city=) + their active therapists (never Deals — call GET /catalog/deals?vendorId=&branchId= separately)',
    tags: ['Catalogue (public)'],
    request: { params: z.object({ slug: z.string() }), query: CatalogVendorQuerySchema },
    responses: { 200: { description: 'Vendor' }, 404: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/catalog/therapists',
    summary:
      'Public therapist listing — active therapists with an active vendor+branch, independent of any Deal ' +
      '(browsable/bookable on their own; call GET /catalog/therapists/{id} for packages)',
    tags: ['Catalogue (public)'],
    request: { query: CatalogTherapistQuerySchema },
    responses: { 200: { description: 'Therapists' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/catalog/therapists/facets',
    summary:
      'Filter-panel counts for the therapist list — same filters as GET /catalog/therapists minus paging/sort; ' +
      'vendors, branches, distance and price (lowest active package), each ignoring its own selection.',
    tags: ['Catalogue (public)'],
    request: { query: CatalogTherapistFacetQuerySchema },
    responses: { 200: { description: 'Therapist facets: { vendors[], branches[], distance[], price | null }' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/catalog/therapists/{id}',
    summary: 'A single public therapist with its active packages — 404s if not currently visible (inactive/hidden vendor or branch)',
    tags: ['Catalogue (public)'],
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Therapist' }, 404: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/catalog/blog-posts',
    summary: 'Public blog post listing — always PUBLISHED only, never accepts a status override',
    tags: ['Catalogue (public)'],
    request: { query: PublicBlogPostListQuerySchema },
    responses: { 200: { description: 'Blog posts' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/catalog/blog-posts/{slug}',
    summary: 'A single public blog post by slug — 404s if not found or not PUBLISHED',
    tags: ['Catalogue (public)'],
    request: { params: z.object({ slug: z.string() }) },
    responses: { 200: { description: 'Blog post' }, 404: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/catalog/about-us',
    summary: 'Public About Us content (singleton — no draft/published concept)',
    tags: ['Catalogue (public)'],
    responses: { 200: { description: 'About Us content' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/catalog/contact-us',
    summary: 'Public Contact Us content (singleton — no draft/published concept)',
    tags: ['Catalogue (public)'],
    responses: { 200: { description: 'Contact Us content' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/catalog/faqs',
    summary: 'Public FAQ list — always isActive only, ordered by sortOrder',
    tags: ['Catalogue (public)'],
    responses: { 200: { description: 'FAQs' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/catalog/blog-categories',
    summary: 'Public blog category list — always isActive only, ordered by sortOrder',
    tags: ['Catalogue (public)'],
    responses: { 200: { description: 'Blog categories' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/catalog/pages/{slug}',
    summary: 'A single public website page (Privacy Policy/Terms of Service/return-refund-policy/Cookie Policy) — 404s if not found or not PUBLISHED',
    tags: ['Catalogue (public)'],
    request: { params: z.object({ slug: z.string() }) },
    responses: { 200: { description: 'Website page' }, 404: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/catalog/how-it-works',
    summary: 'Public How It Works content — { content, steps } with active steps only, ordered by sortOrder',
    tags: ['Catalogue (public)'],
    responses: { 200: { description: 'How It Works content' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/catalog/careers',
    summary: 'Public Careers content — { content, jobs } with PUBLISHED jobs only, ordered by sortOrder',
    tags: ['Catalogue (public)'],
    responses: { 200: { description: 'Careers content' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/catalog/social-links',
    summary: 'Public social media link list — always isActive only, ordered by sortOrder',
    tags: ['Catalogue (public)'],
    responses: { 200: { description: 'Social media links' } },
  });

  // ─── Cart (customer self-service — service deals, products, and therapists) ──

  registry.registerPath({
    method: 'get',
    path: '/cart',
    summary: "The caller's own cart (lazily created if none exists)",
    tags: ['Cart'],
    security: bearer,
    responses: { 200: { description: 'Cart' } },
  });

  registry.registerPath({
    method: 'post',
    path: '/cart/items',
    summary: 'Add a cart line — a service deal (dealId + dealPackageId), a product (productId), or a therapist (therapistId + therapistPackageId)',
    tags: ['Cart'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: CartAddItemSchema } } } },
    responses: { 201: { description: 'Updated cart' }, 409: errorResponse, 422: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/cart/items/{id}',
    summary: 'Update a cart item quantity',
    tags: ['Cart'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: CartUpdateItemSchema } } },
    },
    responses: { 200: { description: 'Updated cart' }, 404: errorResponse },
  });

  registry.registerPath({
    method: 'delete',
    path: '/cart/items/{id}',
    summary: 'Remove an item from the cart',
    tags: ['Cart'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Updated cart' }, 404: errorResponse },
  });

  registry.registerPath({
    method: 'delete',
    path: '/cart',
    summary: 'Clear the cart',
    tags: ['Cart'],
    security: bearer,
    responses: { 200: { description: 'Cleared cart' } },
  });

  // ─── Wishlist (customer self-service, any deal type) ──────────────────────────

  registry.registerPath({
    method: 'get',
    path: '/wishlist',
    summary: "The caller's own wishlist — items whose deal is no longer visible/purchasable are omitted",
    tags: ['Wishlist'],
    security: bearer,
    responses: { 200: { description: 'Wishlist items' } },
  });

  registry.registerPath({
    method: 'post',
    path: '/wishlist',
    summary: 'Add a deal to the wishlist (idempotent — re-adding an already-saved deal is a no-op)',
    tags: ['Wishlist'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: WishlistAddItemSchema } } } },
    responses: { 201: { description: 'Wishlist item' }, 404: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/wishlist/check/{dealId}',
    summary: 'Whether the caller has this deal wishlisted',
    tags: ['Wishlist'],
    security: bearer,
    request: { params: z.object({ dealId: z.string().uuid() }) },
    responses: { 200: { description: 'Wishlisted flag' } },
  });

  registry.registerPath({
    method: 'delete',
    path: '/wishlist/{dealId}',
    summary: "Remove a deal from the caller's wishlist",
    tags: ['Wishlist'],
    security: bearer,
    request: { params: z.object({ dealId: z.string().uuid() }) },
    responses: { 200: { description: 'Removed' }, 404: errorResponse },
  });

  // ─── Orders (Cart convergence — Deal/Product/Therapist unified, customer self-service + admin/vendor) ─

  registry.registerPath({
    method: 'post',
    path: '/orders/checkout',
    summary: "Create an order from the caller's cart (server-recalculated pricing, transactional; may span Deal/Product/Therapist lines)",
    tags: ['Orders'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: OrderCheckoutSchema } } } },
    responses: { 201: { description: 'Created' }, 422: errorResponse, 409: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/orders/me',
    summary: "The caller's own orders",
    tags: ['Orders'],
    security: bearer,
    responses: { 200: { description: 'Orders' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/orders/me/{id}',
    summary: 'A single order, scoped to the caller',
    tags: ['Orders'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Order' }, 404: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/orders/me/{id}/status',
    summary: 'Cancel an order (the only self-service transition)',
    tags: ['Orders'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: OrderCustomerCancelSchema } } },
    },
    responses: { 200: { description: 'Updated' }, 409: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/orders',
    summary: 'List orders (admin: all/filterable by vendorId; vendor: force-scoped to own vendor)',
    tags: ['Orders - Admin'],
    security: bearer,
    responses: { 200: { description: 'Orders' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/orders/{id}',
    summary: 'Get any order by id (admin, or a vendor for its own order only)',
    tags: ['Orders - Admin'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Order' }, 404: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/orders/{id}/status',
    summary: 'Change an order status (admin only, gated on orders:status_change)',
    tags: ['Orders - Admin'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: OrderStatusUpdateSchema } } },
    },
    responses: { 200: { description: 'Updated' }, 403: errorResponse, 409: errorResponse },
  });

  // ─── Payment (Razorpay) ────────────────────────────────────────────────────────

  registry.registerPath({
    method: 'post',
    path: '/orders/me/{id}/pay',
    summary: 'Create (or reuse an in-flight) Razorpay order for the caller\'s own Order — amount server-computed from Order.total',
    tags: ['Payments'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Razorpay order details (providerOrderId, amount, currency, keyId)' }, 409: errorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/orders/me/{id}/pay-cod',
    summary: 'Confirm a Cash on Delivery order — no gateway; creates a CREATED-status COD Payment and moves the Order to CONFIRMED',
    tags: ['Payments'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Order confirmed' }, 409: errorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/orders/me/{id}/verify-payment',
    summary: "Verify the checkout widget's success callback signature server-side",
    tags: ['Payments'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: VerifyPaymentSchema } } },
    },
    responses: { 200: { description: 'Order confirmed' }, 404: errorResponse, 422: errorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/orders/pay-batch',
    summary:
      'Combined checkout (Deal + Therapist + Product together) — one Razorpay order for the SUM of several ' +
      'Orders\' totals; one checkout action, one payment, multiple Order rows under the hood',
    tags: ['Payments'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: OrderBatchSchema } } } },
    responses: { 200: { description: 'Razorpay order details (providerOrderId, amount, currency, keyId)' }, 409: errorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/orders/pay-batch/cod',
    summary: 'Confirm Cash on Delivery for every Order in a combined checkout batch, together in one transaction',
    tags: ['Payments'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: OrderBatchSchema } } } },
    responses: { 200: { description: 'Confirmed orders' }, 409: errorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/orders/pay-batch/verify',
    summary: "Verify the checkout widget's success callback signature once, then confirm every Order in the batch together",
    tags: ['Payments'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: VerifyBatchPaymentSchema } } } },
    responses: { 200: { description: 'Confirmed orders' }, 404: errorResponse, 422: errorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/payments/webhook/razorpay',
    summary: 'Razorpay webhook — signature-verified, idempotent, the authoritative payment-confirmation path',
    tags: ['Payments'],
    responses: { 200: { description: 'Acknowledged' }, 401: errorResponse },
  });

  // ─── Dashboard ─────────────────────────────────────────────────────────────

  registry.registerPath({
    method: 'get',
    path: '/dashboard/stats',
    summary: 'Aggregate marketplace counts (vendors/customers/branches/categories/subCategories/products/deals/orders) and revenue — gated on dashboard:view',
    tags: ['Dashboard'],
    security: bearer,
    responses: {
      200: { description: 'Aggregate stats', content: { 'application/json': { schema: DashboardStatsResponseSchema } } },
      403: errorResponse,
    },
  });

  // ─── Notifications (caller's own inbox — ownership-scoped, not RBAC-scoped) ──

  registry.registerPath({
    method: 'get',
    path: '/notifications',
    summary: "List the caller's own notifications, newest first",
    tags: ['Notifications'],
    security: bearer,
    request: { query: NotificationListQuerySchema },
    responses: { 200: { description: 'Notifications' } },
  });

  registry.registerPath({
    method: 'patch',
    path: '/notifications/{id}/read',
    summary: 'Mark one of the caller\'s own notifications as read',
    tags: ['Notifications'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Updated' }, 404: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/notifications/read-all',
    summary: "Mark all of the caller's own notifications as read",
    tags: ['Notifications'],
    security: bearer,
    responses: { 200: { description: 'Updated' } },
  });

  // ─── Customers (SuperAdmin/staff directory, `customers:view`) ────────────────

  registry.registerPath({
    method: 'get',
    path: '/customers',
    summary: 'List customers (any User holding the customer role) — search/paginate',
    tags: ['Customers'],
    security: bearer,
    responses: { 200: { description: 'Customers' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/customers/{id}',
    summary: 'A single customer, with order counts',
    tags: ['Customers'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Customer' }, 404: errorResponse },
  });

  // ─── Blog Posts (admin CRUD, mirrors Categories' registration style exactly) ─────────────────

  registry.registerPath({
    method: 'get',
    path: '/blog-posts',
    summary: 'List blog posts (?search=, ?status=DRAFT|PUBLISHED, ?categorySlug=)',
    tags: ['Blog Posts'],
    security: bearer,
    responses: { 200: { description: 'Blog posts' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/blog-posts',
    summary: 'Create a blog post',
    tags: ['Blog Posts'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: BlogPostCreateSchema } } } },
    responses: { 201: { description: 'Created' }, 409: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/blog-posts/{id}',
    summary: 'Get a blog post by id',
    tags: ['Blog Posts'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Blog post' }, 404: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/blog-posts/{id}',
    summary: 'Update a blog post',
    tags: ['Blog Posts'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: BlogPostUpdateSchema } } },
    },
    responses: { 200: { description: 'Updated' } },
  });

  registry.registerPath({
    method: 'patch',
    path: '/blog-posts/{id}/status',
    summary: 'Publish/unpublish a blog post (sets publishedAt once, on the first DRAFT -> PUBLISHED transition only)',
    tags: ['Blog Posts'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: BlogPostStatusUpdateSchema } } },
    },
    responses: { 200: { description: 'Updated' } },
  });

  registry.registerPath({
    method: 'delete',
    path: '/blog-posts/{id}',
    summary: 'Delete a blog post',
    tags: ['Blog Posts'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Deleted' } },
  });

  // ─── Blog Post media (shared upload system — image-only, no video) ──────────────────────────

  registry.registerPath({
    method: 'post',
    path: '/blog-posts/{id}/images',
    summary: 'Upload an image for a blog post (JPG/PNG/WEBP, 30KB–80KB)',
    tags: ['Blog Posts'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }), body: mediaFileBody },
    responses: { 201: { description: 'Created' }, 403: errorResponse, 404: errorResponse, 422: errorResponse },
  });

  registry.registerPath({
    method: 'delete',
    path: '/blog-posts/{id}/images/{imageId}',
    summary: 'Delete a blog post image',
    tags: ['Blog Posts'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid(), imageId: z.string().uuid() }) },
    responses: { 200: { description: 'Deleted' }, 403: errorResponse, 404: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/blog-posts/{id}/images/reorder',
    summary: "Reorder a blog post's images",
    tags: ['Blog Posts'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }), body: { content: { 'application/json': { schema: MediaReorderSchema } } } },
    responses: { 200: { description: 'Reordered' }, 403: errorResponse, 404: errorResponse, 422: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/blog-posts/{id}/images/{imageId}/primary',
    summary: "Set a blog post's primary image",
    tags: ['Blog Posts'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid(), imageId: z.string().uuid() }) },
    responses: { 200: { description: 'Updated' }, 403: errorResponse, 404: errorResponse },
  });

  // ─── FAQ (admin CRUD, mirrors Blog Posts' registration style, minus the media sub-paths) ────

  registry.registerPath({
    method: 'get',
    path: '/faqs',
    summary: 'List FAQs (?search=)',
    tags: ['FAQ'],
    security: bearer,
    responses: { 200: { description: 'FAQs' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/faqs',
    summary: 'Create an FAQ',
    tags: ['FAQ'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: FaqCreateSchema } } } },
    responses: { 201: { description: 'Created' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/faqs/{id}',
    summary: 'Get an FAQ by id',
    tags: ['FAQ'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'FAQ' }, 404: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/faqs/{id}',
    summary: 'Update an FAQ',
    tags: ['FAQ'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: FaqUpdateSchema } } },
    },
    responses: { 200: { description: 'Updated' } },
  });

  registry.registerPath({
    method: 'patch',
    path: '/faqs/{id}/status',
    summary: 'Activate/deactivate an FAQ',
    tags: ['FAQ'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: FaqStatusUpdateSchema } } },
    },
    responses: { 200: { description: 'Updated' } },
  });

  registry.registerPath({
    method: 'delete',
    path: '/faqs/{id}',
    summary: 'Delete an FAQ',
    tags: ['FAQ'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Deleted' } },
  });

  // ─── About Us / Contact Us (admin — both singleton rows, no :id in any path) ────────────────

  registry.registerPath({
    method: 'get',
    path: '/about-us',
    summary: 'Get the About Us content (singleton — auto-created with defaults on first read)',
    tags: ['Site Content'],
    security: bearer,
    responses: { 200: { description: 'About Us content' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/about-us',
    summary: 'Update the About Us content (upserts the singleton row)',
    tags: ['Site Content'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: AboutUsUpdateSchema } } } },
    responses: { 200: { description: 'Updated' } },
  });

  registry.registerPath({
    method: 'post',
    path: '/about-us/images',
    summary: 'Upload an image for the About Us page (JPG/PNG/WEBP, 30KB–80KB)',
    tags: ['Site Content'],
    security: bearer,
    request: { body: mediaFileBody },
    responses: { 201: { description: 'Created' }, 403: errorResponse, 422: errorResponse },
  });

  registry.registerPath({
    method: 'delete',
    path: '/about-us/images/{imageId}',
    summary: 'Delete an About Us image',
    tags: ['Site Content'],
    security: bearer,
    request: { params: z.object({ imageId: z.string().uuid() }) },
    responses: { 200: { description: 'Deleted' }, 403: errorResponse, 404: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/about-us/images/reorder',
    summary: "Reorder the About Us page's images",
    tags: ['Site Content'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: MediaReorderSchema } } } },
    responses: { 200: { description: 'Reordered' }, 403: errorResponse, 422: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/about-us/images/{imageId}/primary',
    summary: "Set the About Us page's primary image",
    tags: ['Site Content'],
    security: bearer,
    request: { params: z.object({ imageId: z.string().uuid() }) },
    responses: { 200: { description: 'Updated' }, 403: errorResponse, 404: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/contact-us',
    summary: 'Get the Contact Us content (singleton — auto-created with defaults on first read)',
    tags: ['Site Content'],
    security: bearer,
    responses: { 200: { description: 'Contact Us content' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/contact-us',
    summary: 'Update the Contact Us content (upserts the singleton row)',
    tags: ['Site Content'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: ContactUsUpdateSchema } } } },
    responses: { 200: { description: 'Updated' } },
  });

  // ─── Blog Categories (admin CRUD, mirrors FAQ's registration style, minus media/status) ─────

  registry.registerPath({
    method: 'get',
    path: '/blog-categories',
    summary: 'List blog categories (?search=)',
    tags: ['Blog Categories'],
    security: bearer,
    responses: { 200: { description: 'Blog categories' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/blog-categories',
    summary: 'Create a blog category',
    tags: ['Blog Categories'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: BlogCategoryCreateSchema } } } },
    responses: { 201: { description: 'Created' }, 409: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/blog-categories/{id}',
    summary: 'Get a blog category by id',
    tags: ['Blog Categories'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Blog category' }, 404: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/blog-categories/{id}',
    summary: 'Update a blog category (isActive is a plain field here — no separate /status route)',
    tags: ['Blog Categories'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: BlogCategoryUpdateSchema } } },
    },
    responses: { 200: { description: 'Updated' } },
  });

  registry.registerPath({
    method: 'delete',
    path: '/blog-categories/{id}',
    summary: 'Delete a blog category (must have no referencing blog posts)',
    tags: ['Blog Categories'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Deleted' }, 409: errorResponse },
  });

  // ─── Website Pages (admin — the 4 fixed legal pages; no create/delete route) ────────────────

  registry.registerPath({
    method: 'get',
    path: '/website-pages',
    summary: 'List website pages (?search=) — always the 4 fixed legal pages',
    tags: ['Website Pages'],
    security: bearer,
    responses: { 200: { description: 'Website pages' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/website-pages/{id}',
    summary: 'Get a website page by id',
    tags: ['Website Pages'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Website page' }, 404: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/website-pages/{id}',
    summary: 'Update a website page (title/content/status/meta — slug is fixed, not editable)',
    tags: ['Website Pages'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: WebsitePageUpdateSchema } } },
    },
    responses: { 200: { description: 'Updated' } },
  });

  // ─── How It Works (admin — singleton hero content + a reorderable list of steps) ────────────

  registry.registerPath({
    method: 'get',
    path: '/how-it-works',
    summary: 'Get the How It Works hero content (singleton — auto-created with defaults on first read)',
    tags: ['How It Works'],
    security: bearer,
    responses: { 200: { description: 'How It Works content' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/how-it-works',
    summary: 'Update the How It Works hero content (upserts the singleton row)',
    tags: ['How It Works'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: HowItWorksContentUpdateSchema } } } },
    responses: { 200: { description: 'Updated' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/how-it-works/steps',
    summary: 'List How It Works steps',
    tags: ['How It Works'],
    security: bearer,
    responses: { 200: { description: 'Steps' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/how-it-works/steps',
    summary: 'Create a How It Works step',
    tags: ['How It Works'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: HowItWorksStepCreateSchema } } } },
    responses: { 201: { description: 'Created' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/how-it-works/steps/reorder',
    summary: "Reorder the How It Works steps (must supply every current step's id)",
    tags: ['How It Works'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: HowItWorksStepReorderSchema } } } },
    responses: { 200: { description: 'Reordered' }, 422: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/how-it-works/steps/{id}',
    summary: 'Update a How It Works step',
    tags: ['How It Works'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: HowItWorksStepUpdateSchema } } },
    },
    responses: { 200: { description: 'Updated' } },
  });

  registry.registerPath({
    method: 'delete',
    path: '/how-it-works/steps/{id}',
    summary: 'Delete a How It Works step',
    tags: ['How It Works'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Deleted' } },
  });

  // ─── Careers (admin — singleton hero content + full CRUD job listings) ──────────────────────

  registry.registerPath({
    method: 'get',
    path: '/careers',
    summary: 'Get the Careers hero content (singleton — auto-created with defaults on first read)',
    tags: ['Careers'],
    security: bearer,
    responses: { 200: { description: 'Careers content' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/careers',
    summary: 'Update the Careers hero content (upserts the singleton row)',
    tags: ['Careers'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: CareersPageContentUpdateSchema } } } },
    responses: { 200: { description: 'Updated' } },
  });

  registry.registerPath({
    method: 'get',
    path: '/careers/jobs',
    summary: 'List job listings (?search=, ?status=DRAFT|PUBLISHED)',
    tags: ['Careers'],
    security: bearer,
    responses: { 200: { description: 'Job listings' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/careers/jobs',
    summary: 'Create a job listing',
    tags: ['Careers'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: CareersJobListingCreateSchema } } } },
    responses: { 201: { description: 'Created' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/careers/jobs/{id}',
    summary: 'Get a job listing by id',
    tags: ['Careers'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Job listing' }, 404: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/careers/jobs/{id}',
    summary: 'Update a job listing',
    tags: ['Careers'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: CareersJobListingUpdateSchema } } },
    },
    responses: { 200: { description: 'Updated' } },
  });

  registry.registerPath({
    method: 'patch',
    path: '/careers/jobs/{id}/status',
    summary: 'Publish/unpublish a job listing',
    tags: ['Careers'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: CareersJobListingStatusUpdateSchema } } },
    },
    responses: { 200: { description: 'Updated' } },
  });

  registry.registerPath({
    method: 'delete',
    path: '/careers/jobs/{id}',
    summary: 'Delete a job listing',
    tags: ['Careers'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Deleted' } },
  });

  // ─── Social Media Links (admin CRUD, mirrors FAQ's registration style, minus media/status) ──

  registry.registerPath({
    method: 'get',
    path: '/social-media',
    summary: 'List social media links (?search=)',
    tags: ['Social Media'],
    security: bearer,
    responses: { 200: { description: 'Social media links' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/social-media',
    summary: 'Create a social media link',
    tags: ['Social Media'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: SocialMediaLinkCreateSchema } } } },
    responses: { 201: { description: 'Created' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/social-media/{id}',
    summary: 'Get a social media link by id',
    tags: ['Social Media'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Social media link' }, 404: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/social-media/{id}',
    summary: 'Update a social media link (isActive is a plain field here — no separate /status route)',
    tags: ['Social Media'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: SocialMediaLinkUpdateSchema } } },
    },
    responses: { 200: { description: 'Updated' } },
  });

  registry.registerPath({
    method: 'delete',
    path: '/social-media/{id}',
    summary: 'Delete a social media link',
    tags: ['Social Media'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Deleted' } },
  });

  // ─── Business module stubs ───────────────────────────────────────────────────

  for (const tag of ['inventory']) {
    registry.registerPath({
      method: 'get',
      path: `/${tag}`,
      summary: `List ${tag} (stub — gated by requirePermission('${tag}', 'view'))`,
      tags: ['Business modules (stub)'],
      security: bearer,
      responses: { 200: { description: 'Empty list' }, 403: errorResponse },
    });
  }

  // ─── Reports (real — superadmin dashboard, all gated on reports:view) ────────

  for (const path of ['/reports/summary', '/reports/vendor-wise', '/reports/branch-wise', '/reports/month-wise', '/reports/service-vs-product', '/reports/payment-method']) {
    registry.registerPath({
      method: 'get',
      path,
      summary: `Reports dashboard — ${path.replace('/reports/', '').replace(/-/g, ' ')}`,
      tags: ['Reports'],
      security: bearer,
      request: { query: ReportFiltersQuerySchema },
      responses: { 200: { description: 'Report data' }, 403: errorResponse },
    });
  }

  registry.registerPath({
    method: 'get',
    path: '/reports/top-vendors',
    summary: 'Reports dashboard — top vendors by revenue or order count',
    tags: ['Reports'],
    security: bearer,
    request: { query: TopVendorsQuerySchema },
    responses: { 200: { description: 'Top vendors' }, 403: errorResponse },
  });

  for (const path of ['/reports/top-products', '/reports/top-services']) {
    registry.registerPath({
      method: 'get',
      path,
      summary: `Reports dashboard — ${path.replace('/reports/', '').replace(/-/g, ' ')}`,
      tags: ['Reports'],
      security: bearer,
      request: { query: TopListQuerySchema },
      responses: { 200: { description: 'Top list' }, 403: errorResponse },
    });
  }

  // ─── Accounts, Member Settlements & Purchase Verification ───────────────────

  registry.registerPath({
    method: 'get',
    path: '/accounts/overview',
    summary: 'Accounts Overview — collections, commission, member liability, pending/on hold/ready-for-payout/paid totals',
    tags: ['Accounts'],
    security: bearer,
    responses: { 200: { description: 'Overview totals' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/accounts/customer-payments',
    summary: 'Customer payments ledger (paginated)',
    tags: ['Accounts'],
    security: bearer,
    request: { query: CustomerPaymentsQuerySchema },
    responses: { 200: { description: 'Customer payments' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/accounts/customer-payments/export',
    summary: 'Customer payments ledger — CSV export',
    tags: ['Accounts'],
    security: bearer,
    request: { query: CustomerPaymentsQuerySchema },
    responses: { 200: { description: 'CSV file' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/accounts/finance-settings',
    summary: 'Commission/hold-period/completion-OTP configuration (singleton)',
    tags: ['Accounts'],
    security: bearer,
    responses: { 200: { description: 'Finance settings' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'put',
    path: '/accounts/finance-settings',
    summary: 'Update the finance settings singleton',
    tags: ['Accounts'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: FinanceSettingsUpdateSchema } } } },
    responses: { 200: { description: 'Updated' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/settlements/members',
    summary: 'Vendor-wise settlement aggregates (pending/on hold/ready-for-payout/paid)',
    tags: ['Member Settlements'],
    security: bearer,
    request: { query: MemberSettlementsQuerySchema },
    responses: { 200: { description: 'Vendor aggregates' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/settlements/members/{vendorId}',
    summary: 'A vendor\'s bank details, order-wise statement, eligible items, payout history, and audit trail',
    tags: ['Member Settlements'],
    security: bearer,
    request: { params: z.object({ vendorId: z.string().uuid() }) },
    responses: { 200: { description: 'Vendor settlement detail' }, 403: errorResponse, 404: errorResponse },
  });

  registry.registerPath({
    method: 'put',
    path: '/settlements/members/{vendorId}/commission-rate',
    summary: "Override a vendor's commission rate (null clears back to the global default)",
    tags: ['Member Settlements'],
    security: bearer,
    request: {
      params: z.object({ vendorId: z.string().uuid() }),
      body: { content: { 'application/json': { schema: VendorCommissionRateUpdateSchema } } },
    },
    responses: { 200: { description: 'Updated' }, 403: errorResponse, 404: errorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/settlements/members/{vendorId}/payouts',
    summary: 'Record a manual bank-transfer payout (Super-Admin only, even if another role holds the approve permission)',
    tags: ['Member Settlements'],
    security: bearer,
    request: {
      params: z.object({ vendorId: z.string().uuid() }),
      body: { content: { 'application/json': { schema: RecordPayoutSchema } } },
    },
    responses: { 201: { description: 'Payout recorded' }, 403: errorResponse, 404: errorResponse, 409: errorResponse, 422: errorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/vouchers/verify',
    summary: 'Scan/verify a voucher code (member — never mutates state)',
    tags: ['Purchase Verification'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: VoucherVerifySchema } } } },
    responses: { 200: { description: 'Scan result' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/vouchers/pending-fulfilment',
    summary: "The caller's own still-open deal/therapist and product entitlements (Orders page lists)",
    tags: ['Purchase Verification'],
    security: bearer,
    responses: { 200: { description: 'Pending fulfilment lists' }, 403: errorResponse },
  });

  for (const [path, summary, schema] of [
    ['/vouchers/{code}/start', 'Start a service voucher', undefined],
    ['/vouchers/{code}/finish-service', 'Finish a started deal/therapist service voucher (no OTP)', undefined],
    ['/vouchers/{code}/pick-up', 'Mark a product voucher picked up in person (no OTP, no QR)', undefined],
    ['/vouchers/{code}/ship', 'Mark a product voucher shipped', VoucherShipSchema],
  ] as const) {
    registry.registerPath({
      method: 'post',
      path,
      summary,
      tags: ['Purchase Verification'],
      security: bearer,
      request: {
        params: z.object({ code: z.string() }),
        ...(schema ? { body: { content: { 'application/json': { schema } } } } : {}),
      },
      responses: { 200: { description: 'Updated' }, 403: errorResponse, 404: errorResponse, 409: errorResponse },
    });
  }

  registry.registerPath({
    method: 'post',
    path: '/vouchers/{code}/record-delivery-evidence',
    summary: 'Record delivery evidence (photo + note) for a shipped product voucher',
    tags: ['Purchase Verification'],
    security: bearer,
    request: {
      params: z.object({ code: z.string() }),
      body: { content: { 'multipart/form-data': { schema: z.object({ file: z.any().openapi({ type: 'string', format: 'binary' }), note: z.string().optional() }) } } },
    },
    responses: { 200: { description: 'Updated' }, 403: errorResponse, 404: errorResponse, 409: errorResponse, 422: errorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/disputes',
    summary: 'Raise a dispute on one of the caller\'s own purchased items (customer)',
    tags: ['Disputes & Refunds'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: DisputeCreateSchema } } } },
    responses: { 201: { description: 'Created' }, 404: errorResponse, 409: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/disputes',
    summary: 'List disputes (admin)',
    tags: ['Disputes & Refunds'],
    security: bearer,
    request: { query: DisputeListQuerySchema },
    responses: { 200: { description: 'Disputes' }, 403: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/disputes/{id}',
    summary: 'Get a dispute by id (admin)',
    tags: ['Disputes & Refunds'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Dispute' }, 403: errorResponse, 404: errorResponse },
  });

  registry.registerPath({
    method: 'patch',
    path: '/disputes/{id}/status',
    summary: 'Move a dispute from OPEN to UNDER_REVIEW (admin)',
    tags: ['Disputes & Refunds'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Updated' }, 403: errorResponse, 404: errorResponse, 409: errorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/disputes/{id}/resolve',
    summary: "Resolve a dispute — REFUNDED requires 'approve', NO_ACTION/OTHER require 'reject' (admin)",
    tags: ['Disputes & Refunds'],
    security: bearer,
    request: {
      params: z.object({ id: z.string().uuid() }),
      body: { content: { 'application/json': { schema: DisputeResolveSchema } } },
    },
    responses: { 200: { description: 'Resolved' }, 403: errorResponse, 404: errorResponse, 409: errorResponse },
  });

  registry.registerPath({
    method: 'post',
    path: '/refunds',
    summary: 'Create a refund for an order item (admin)',
    tags: ['Disputes & Refunds'],
    security: bearer,
    request: { body: { content: { 'application/json': { schema: RefundCreateSchema } } } },
    responses: { 201: { description: 'Created' }, 404: errorResponse, 409: errorResponse, 422: errorResponse },
  });

  registry.registerPath({
    method: 'get',
    path: '/refunds/order-item/{id}',
    summary: 'List refunds for an order item (admin)',
    tags: ['Disputes & Refunds'],
    security: bearer,
    request: { params: z.object({ id: z.string().uuid() }) },
    responses: { 200: { description: 'Refunds' }, 403: errorResponse },
  });

  const generator = new OpenApiGeneratorV31(registry.definitions);
  return generator.generateDocument({
    openapi: '3.1.0',
    info: { title: 'MSD API', version: '1.0.0', description: 'Massage deals — RBAC, auth, and business module stubs.' },
    servers: [{ url: '/api/v1' }],
  });
}
