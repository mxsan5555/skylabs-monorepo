import './config/env';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env';
import { passport, configurePassport } from './lib/passport';
import { buildOpenApiDocument } from './openapi/registry';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import authRoutes from './routes/auth.routes';
import rbacRoutes from './routes/rbac.routes';
import customersRoutes from './routes/customers.routes';
import vendorsRoutes from './routes/vendors.routes';
import membersRoutes from './routes/members.routes';
import internalJobsRoutes from './routes/internal-jobs.routes';
import vendorPublicRoutes from './routes/vendor-public.routes';
import categoriesRoutes from './routes/categories.routes';
import blogPostsRoutes, { createBlogPostsRouter } from './routes/blog-posts.routes';
import blogCategoriesRoutes from './routes/blog-categories.routes';
import faqsRoutes from './routes/faqs.routes';
import siteContentRoutes from './routes/site-content.routes';
import websitePagesRoutes from './routes/website-pages.routes';
import howItWorksRoutes from './routes/how-it-works.routes';
import careersRoutes from './routes/careers.routes';
import socialMediaRoutes from './routes/social-media.routes';
import popularTagsRoutes from './routes/popular-tags.routes';
import popularTreatmentsRoutes from './routes/popular-treatments.routes';
import promotionsRoutes from './routes/promotions.routes';
import homeHeroRoutes from './routes/home-hero.routes';
import homeTagSectionsRoutes from './routes/home-tag-sections.routes';
import catalogRoutes from './routes/catalog.routes';
import geoRoutes from './routes/geo.routes';
import cartRoutes from './routes/cart.routes';
import wishlistRoutes from './routes/wishlist.routes';
import ordersRoutes from './routes/orders.routes';
import paymentRoutes from './routes/payment.routes';
import productsRoutes from './routes/products.routes';
import inventoryRoutes from './routes/inventory.routes';
import reportsRoutes from './routes/reports.routes';
import dashboardRoutes from './routes/dashboard.routes';
import notificationsRoutes from './routes/notifications.routes';
import customerRoutes from './routes/customersummary.routes';
import supportRoutes from './routes/support.routes';
import contactRoutes from './routes/contact.routes';
import accountsRoutes from './routes/accounts.routes';
import settlementsRoutes from './routes/settlements.routes';
import vouchersRoutes from './routes/vouchers.routes';
import disputesRoutes from './routes/disputes.routes';
import refundsRoutes from './routes/refunds.routes';
import { requestLogger } from './middleware/requestLogger';
import { geoRateLimiter } from './middleware/rateLimiter';
/**
 * The Express app, wired up but not listening. Split out of main.ts so Supertest can
 * `import app from '../app'` and drive requests in-process without opening a real port
 * or requiring a reachable Postgres (routes/services hit `lib/prisma`'s singleton, which
 * tests mock at the module boundary — see src/test-utils/prisma-mock.ts).
 */
export function createApp(): express.Express {
  const app = express();
  app.set('trust proxy', env.trustProxyHops);
  // First, so every response (docs, errors, 404s) carries X-Request-Id and gets one log line.
  app.use(requestLogger);

  // Swagger UI needs inline scripts, so it is mounted before helmet's Content-Security-Policy.
  if (env.apiDocsEnabled) {
    app.use('/docs', swaggerUi.serve, swaggerUi.setup(buildOpenApiDocument()));
  }
  app.use(helmet());
  app.use(cors({ origin: env.corsOrigin, credentials: true }));
  app.use(cookieParser());
  // `verify` captures the exact raw bytes onto req.rawBody — payment.routes.ts's webhook needs
  // these (not a re-serialized JSON.stringify of the parsed body) to match Razorpay's HMAC
  // signature, which is computed over the literal request body it sent.
  app.use(
    express.json({
      limit: '100kb',
      verify: (req, _res, buf) => {
        (req as express.Request & { rawBody?: Buffer }).rawBody = buf;
      },
    }),
  );

  configurePassport();
  app.use(passport.initialize());

  // Uploaded media (Deal/Product/Therapist/Vendor/Category/CMS images+video) lives in
  // Cloudflare R2 and is served directly from R2's public URL — the API no longer serves the
  // bytes. The DB stores the relative `storageKey`; the frontend prefixes `VITE_MEDIA_BASE_URL`
  // (see media-storage.ts's doc comment and apps/msd/src/api/media.ts's resolveMediaUrl).

  const api = express.Router();
  // Public, unauthenticated liveness probe for the process host (Railway healthcheckPath).
  // No DB call — it only proves the process is up and serving.
  api.get('/health', (_req, res) => {
    res.json({ data: { status: 'ok', app: 'msd-api' }, error: null });
  });
  api.use('/auth', authRoutes);
  api.use('/rbac', rbacRoutes);
  api.use('/customers', customersRoutes);
  api.use('/customer', customerRoutes);
  api.use('/customer/support', supportRoutes);
  // Mounted BEFORE the authenticated `/vendors` router so `POST /vendors/public/register`
  // (no `authenticate`) is matched first — same "public-first" ordering discipline as
  // `catalogRoutes` below, just sharing the `/vendors` prefix instead of its own.
  api.use('/members', membersRoutes);
  api.use('/internal/jobs', internalJobsRoutes);
  api.use('/vendors/public', vendorPublicRoutes);
  api.use('/vendors', vendorsRoutes);
  api.use('/categories', categoriesRoutes);
  api.use('/blog-posts', blogPostsRoutes);
  api.use('/blog-articles', createBlogPostsRouter('cms.blog.articles'));
  api.use('/blog-categories', blogCategoriesRoutes);
  api.use('/faqs', faqsRoutes);
  // site-content.routes.ts declares its own full paths (`/about-us`, `/contact-us`) rather than
  // living under a shared resource prefix — see that file's own doc comment — so it mounts at
  // the API root, not a sub-path, to avoid double-prefixing (e.g. NOT /site-content/about-us).
  api.use('/', siteContentRoutes);
  api.use('/website-pages', websitePagesRoutes);
  api.use('/how-it-works', howItWorksRoutes);
  api.use('/careers', careersRoutes);
  api.use('/social-media', socialMediaRoutes);
  api.use('/popular-tags', popularTagsRoutes);
  api.use('/popular-treatments', popularTreatmentsRoutes);
  api.use('/promotions', promotionsRoutes);
  api.use('/home-hero', homeHeroRoutes);
  api.use('/home-tag-sections', homeTagSectionsRoutes);
  api.use('/catalog', catalogRoutes);
  // Rate-limited per IP (PLANNING.md §4 Location, D40, ST-53) — every /geo/* route is public.
  api.use('/geo', geoRateLimiter, geoRoutes);
  api.use('/cart', cartRoutes);
  api.use('/wishlist', wishlistRoutes);
  api.use('/orders', ordersRoutes);
  api.use('/payments', paymentRoutes);
  api.use('/products', productsRoutes);
  api.use('/inventory', inventoryRoutes);
  api.use('/reports', reportsRoutes);
  api.use('/dashboard', dashboardRoutes);
  api.use('/notifications', notificationsRoutes);
  api.use('/contact', contactRoutes);
  api.use('/accounts', accountsRoutes);
  api.use('/settlements', settlementsRoutes);
  api.use('/vouchers', vouchersRoutes);
  api.use('/disputes', disputesRoutes);
  api.use('/refunds', refundsRoutes);

  app.use('/api/v1', api);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp();
export default app;
