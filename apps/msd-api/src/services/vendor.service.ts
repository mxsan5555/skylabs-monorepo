import { randomUUID } from 'crypto';
import type { z } from 'zod';
import { prisma } from '../lib/prisma';
import { ApiError } from '../lib/http';
import { ensureUniqueSlug } from '../lib/slug';
import { sanitizeRichText } from '../lib/rich-text';
import { resolveGoogleMapsLocation } from '../providers/maps/googleMapsUrlResolver.provider';
import { geocodeAddress } from '../providers/maps/googlePlaces.provider';
import { resolveLandmark } from './vendor-landmark';
import { getUserOrThrow, replaceUserRole, serializeUser } from './user.service';
import { listActiveCategories, assertCategoryOfType } from './category.service';
import { getProductScopedOrThrow } from './product.service';
import * as mediaService from './media.service';
import type { MediaFile } from './media.service';
import { documentsSummary } from './member-document.service';
import { documentsDueAt } from './member-reminder-policy';
import { sendMemberNotice } from './member-notice.service';
import { ROLE_KEYS } from '../lib/role-keys';
import {
  Prisma,
  type OrderStatus,
  type MemberStatus,
  type MemberDocumentStatus,
  type KycStatus,
} from '../generated/prisma-client';
import type {
  VendorCreateSchema,
  VendorUpdateSchema,
  MemberCreateSchema,
  VendorSelfUpdateSchema,
  BranchCreateSchema,
  BranchUpdateSchema,
  TherapistCreateSchema,
  TherapistUpdateSchema,
  TherapistPackageCreateSchema,
  TherapistPackageUpdateSchema,
} from '../schemas/vendor.schema';

type VendorCreateInput = z.infer<typeof VendorCreateSchema>;
type VendorUpdateInput = z.infer<typeof VendorUpdateSchema>;
type MemberCreateInput = z.infer<typeof MemberCreateSchema>;
type VendorSelfUpdateInput = z.infer<typeof VendorSelfUpdateSchema>;
type BranchCreateInput = z.infer<typeof BranchCreateSchema>;
type BranchUpdateInput = z.infer<typeof BranchUpdateSchema>;
type TherapistCreateInput = z.infer<typeof TherapistCreateSchema>;
type TherapistUpdateInput = z.infer<typeof TherapistUpdateSchema>;
type TherapistPackageCreateInput = z.infer<typeof TherapistPackageCreateSchema>;
type TherapistPackageUpdateInput = z.infer<typeof TherapistPackageUpdateSchema>;

/** Fields that, once edited after a KYC rejection, mean the vendor is resubmitting. */
const KYC_RELEVANT_FIELDS = ['gstNumber', 'panNumber', 'businessRegistrationNumber', 'kycDocuments'] as const;

/**
 * Resolves `mapLocationUrl` into `latitude`/`longitude` for a Vendor/Branch CREATE — a no-op
 * (returns `{}`) when the caller didn't supply a map link at all, matching today's
 * optional-coordinates behavior (a vendor/branch can still be created with no location set).
 */
async function resolveMapLocationForCreate(
  mapLocationUrl: string | undefined,
): Promise<{ mapLocationUrl?: string; latitude?: number; longitude?: number }> {
  if (!mapLocationUrl) return {};
  const { latitude, longitude } = await resolveGoogleMapsLocation(mapLocationUrl);
  return { mapLocationUrl, latitude, longitude };
}

/**
 * Resolves `mapLocationUrl` into `latitude`/`longitude` for a Vendor/Branch UPDATE.
 * - `mapLocationUrl` absent from the input entirely → `{}`, existing `mapLocationUrl`/
 *   `latitude`/`longitude` untouched (today's "don't touch what wasn't sent" behavior).
 * - `mapLocationUrl` present but byte-identical to what's already stored → `{}` too — avoids an
 *   unnecessary re-resolve (network hop + redirect chase) when nothing actually changed.
 * - `mapLocationUrl` present and different (including "was empty, now set") → re-resolve and
 *   return the fresh `mapLocationUrl`/`latitude`/`longitude` trio.
 */
async function resolveMapLocationForUpdate(
  input: { mapLocationUrl?: string },
  currentMapLocationUrl: string | null | undefined,
): Promise<{ mapLocationUrl?: string; latitude?: number; longitude?: number }> {
  if (input.mapLocationUrl === undefined) return {};
  if (input.mapLocationUrl === currentMapLocationUrl) return {};
  const { latitude, longitude } = await resolveGoogleMapsLocation(input.mapLocationUrl);
  return { mapLocationUrl: input.mapLocationUrl, latitude, longitude };
}

/**
 * ST-59 (PLANNING §4 Location, D40: "radius search only finds branches with latitude and
 * longitude") — a fallback for when a Branch ends up with no coordinates from `mapLocationUrl`
 * at all (never typed one, or it was removed): geocodes the branch's own address fields via
 * Google instead of leaving it permanently unfindable by the Location radius search. Never
 * throws — matches this codebase's "documents/location are a follow-up, never a gate" posture
 * (§2.3): a missing `GOOGLE_MAPS_API_KEY`, a Google failure, or no match for the address just
 * leaves the branch without coordinates, exactly like today.
 */
async function geocodeBranchAddressFallback(fields: {
  address?: string | null;
  addressLine2?: string | null;
  city: string;
  state: string;
  pincode?: string | null;
}): Promise<{ latitude: number; longitude: number } | null> {
  const line = [fields.address, fields.addressLine2, fields.city, fields.state, fields.pincode, 'India']
    .filter((part): part is string => Boolean(part))
    .join(', ');
  try {
    return await geocodeAddress(line);
  } catch (err) {
    console.error(`[vendor.service] branch address geocode fallback failed: ${(err as Error).message}`);
    return null;
  }
}

/** Minimal, non-sensitive summary of the linked User — no session/token/auth data — shown as
 *  "Vendor Account" in the admin UI so it's unambiguous which login owns a given vendor. */
const OWNER_SUMMARY_SELECT = {
  select: {
    id: true,
    name: true,
    email: true,
    phone: true,
    status: true,
    roles: { select: { role: { select: { id: true, key: true, name: true } } } },
  },
} as const;

/** Declared outside the various Vendor `include` objects' own `as const` (and explicitly typed,
 *  not inferred) so this stays the mutable array Prisma's generated types expect — same gotcha
 *  as DEAL_PACKAGE_ORDER_BY/DEAL_IMAGE_ORDER_BY further down this file. */
const VENDOR_IMAGE_ORDER_BY: Prisma.VendorImageOrderByWithRelationInput[] = [
  { isPrimary: 'desc' },
  { sortOrder: 'asc' },
];
/** Shared by every Vendor read/write include below — `getVendorByOwnerUserId`/
 *  `updateSelfVendor` used to each have their own bespoke include (or none at all), which is
 *  exactly the kind of per-endpoint drift that silently left a media include out of one read
 *  path in an earlier round of this same work (see `listDeals`'s equivalent gap) — one shared
 *  const here instead. */
/** Documents carry only what `documentsSummary` and `computeProfileCompletion` read. Hash,
 *  ciphertext, masked number, storage key and filename never ride along on a member response;
 *  the documents endpoints serve those to viewers allowed to see them. */
const SAFE_DOCUMENT_SELECT = { select: { id: true, documentType: true, status: true } } as const;
const VENDOR_MEDIA_INCLUDE = { mediaImages: { orderBy: VENDOR_IMAGE_ORDER_BY }, mediaVideo: true, documents: SAFE_DOCUMENT_SELECT } as const;

/** Standard `include` for any Vendor read/write that should carry its linked-owner summary + branch count. */
const OWNER_INCLUDE = { _count: { select: { branches: true, deals: true, products: true, therapists: true } }, owner: OWNER_SUMMARY_SELECT, ...VENDOR_MEDIA_INCLUDE } as const;

export interface VendorLiveCounts {
  branches: number;
  deals: number;
  products: number;
  therapists: number;
}

const EMPTY_LIVE_COUNTS: VendorLiveCounts = { branches: 0, deals: 0, products: 0, therapists: 0 };

/** Adds `liveCounts` (branches/products/therapists that are active, deals that are ACTIVE and
 *  APPROVED) beside the all-rows `_count`, so the admin can show "5 of 18" instead of one number
 *  that silently includes drafts and inactive items. Four grouped queries for the whole page,
 *  not per vendor. Attached by the list/detail routes only: `getVendorOrThrow` is also used as
 *  an existence check all over this file and must stay cheap. */
export async function attachLiveCounts<T extends { id: string }>(vendors: T[]): Promise<(T & { liveCounts: VendorLiveCounts })[]> {
  if (vendors.length === 0) return [];
  const vendorId = { in: vendors.map((v) => v.id) };
  const [branches, deals, products, therapists] = await Promise.all([
    prisma.branch.groupBy({ by: ['vendorId'], where: { vendorId, isActive: true }, _count: { _all: true } }),
    prisma.deal.groupBy({ by: ['vendorId'], where: { vendorId, status: 'ACTIVE' }, _count: { _all: true } }),
    prisma.product.groupBy({ by: ['vendorId'], where: { vendorId, isActive: true }, _count: { _all: true } }),
    prisma.therapist.groupBy({ by: ['vendorId'], where: { vendorId, isActive: true }, _count: { _all: true } }),
  ]);
  const toMap = (rows: { vendorId: string; _count: { _all: number } }[]) => new Map(rows.map((r) => [r.vendorId, r._count._all]));
  const byKey = { branches: toMap(branches), deals: toMap(deals), products: toMap(products), therapists: toMap(therapists) };
  return vendors.map((v) => ({
    ...v,
    liveCounts: {
      ...EMPTY_LIVE_COUNTS,
      branches: byKey.branches.get(v.id) ?? 0,
      deals: byKey.deals.get(v.id) ?? 0,
      products: byKey.products.get(v.id) ?? 0,
      therapists: byKey.therapists.get(v.id) ?? 0,
    },
  }));
}

/** Resolves `createdByUserId` to the creator's display name for the list/detail responses —
 *  one batched `User` lookup for the whole page (same spirit as `attachLiveCounts`), not a
 *  per-row join. Self-registered vendors (`createdByUserId: null`) and any historical row whose
 *  creator User no longer resolves both come back as `createdByName: null`; the frontend shows
 *  "Not recorded" rather than inventing a creator. */
export async function attachCreatorNames<T extends { createdByUserId: string | null }>(
  vendors: T[],
): Promise<(T & { createdByName: string | null })[]> {
  const ids = [...new Set(vendors.map((v) => v.createdByUserId).filter((id): id is string => Boolean(id)))];
  const creators = ids.length
    ? await prisma.user.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } })
    : [];
  const nameById = new Map(creators.map((c) => [c.id, c.name]));
  return vendors.map((v) => ({ ...v, createdByName: v.createdByUserId ? nameById.get(v.createdByUserId) ?? null : null }));
}


interface RawOwner {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  status: string;
  roles: { role: { id: string; key: string; name: string } }[];
}

/** Flattens `owner.roles` from Prisma's join shape (`[{ role: {...} }]`) to `[{...}]` —
 *  matches the shape `userService.listUsers`/`serializeUser` already returns, so the
 *  frontend's "Vendor Account" display and "select existing user" search share one type. */
type SafeDocument = { id: string; documentType: string; status: string };

/** Rebuilds `documents` from picked fields, so a row that carries more than the select (a
 *  future include change, a test double) still never leaks a secret column. */
function withSafeDocuments<T extends { documents?: SafeDocument[] }>(vendor: T): T {
  if (!vendor.documents) return vendor;
  return { ...vendor, documents: vendor.documents.map((d) => ({ id: d.id, documentType: d.documentType, status: d.status })) };
}

function serializeVendor<T extends { owner: RawOwner | null; documents?: SafeDocument[]; documentsDueAt?: Date | null }>(vendor: T) {
  return {
    ...withSafeDocuments(vendor),
    owner: vendor.owner ? { ...vendor.owner, roles: vendor.owner.roles.map((r) => r.role) } : null,
    documentsSummary: documentsSummary(vendor.documents ?? [], vendor.documentsDueAt ?? null),
  };
}

// ─── Vendor: admin surface ───────────────────────────────────────────────────

export async function listVendors(opts: {
  page: number;
  pageSize: number;
  search?: string;
  status?: MemberStatus;
  documents?: 'incomplete';
  reviewFlag?: 'true';
  sort?: 'businessName' | 'status' | 'documentsDueAt';
  dir?: 'asc' | 'desc';
}) {
  const providedStatuses: MemberDocumentStatus[] = ['SUBMITTED', 'APPROVED'];
  const where: Prisma.MemberWhereInput = {
    // Archived (deleted) members only show when asked for, so they can be found and restored.
    status: opts.status ?? { not: 'ARCHIVED' },
    ...(opts.reviewFlag ? { reviewFlaggedAt: { not: null } } : {}),
    ...(opts.documents === 'incomplete'
      ? {
          OR: (['AADHAAR', 'PAN', 'GST'] as const).map((documentType) => ({
            documents: { none: { documentType, status: { in: providedStatuses } } },
          })),
        }
      : {}),
    ...(opts.search
      ? {
          AND: [
            {
              OR: [
                { businessName: { contains: opts.search, mode: 'insensitive' as const } },
                { businessEmail: { contains: opts.search, mode: 'insensitive' as const } },
                { ownerMobile: { contains: opts.search } },
              ],
            },
          ],
        }
      : {}),
  };
  // `id` breaks ties so paging stays stable when many rows share a status or due date.
  const orderBy: Prisma.MemberOrderByWithRelationInput[] = opts.sort
    ? [{ [opts.sort]: opts.dir ?? 'asc' }, { id: 'asc' }]
    : [{ createdAt: 'desc' }];
  const [items, total] = await Promise.all([
    prisma.member.findMany({
      where,
      orderBy,
      skip: (opts.page - 1) * opts.pageSize,
      take: opts.pageSize,
      include: OWNER_INCLUDE,
    }),
    prisma.member.count({ where }),
  ]);
  return { items: items.map(serializeVendor), total };
}

export async function getVendorOrThrow(id: string) {
  const vendor = await prisma.member.findUnique({ where: { id }, include: OWNER_INCLUDE });
  if (!vendor) throw new ApiError('NOT_FOUND', 'Vendor not found');
  return serializeVendor(vendor);
}

/** Sets the `member` role on a newly-linked owner (single-role model, see `replaceUserRole`);
 *  the only way a User gains vendor-portal access. */
async function ensureVendorRoleAssigned(userId: string) {
  const vendorRole = await prisma.role.findUnique({ where: { key: ROLE_KEYS.member } });
  if (!vendorRole) return; // defensive — seed.ts always creates the six system roles
  await replaceUserRole(userId, vendorRole.id);
}

/**
 * Vendor owner identity is ALWAYS a brand-new User — a Vendor must never be linked to an
 * existing account (customer, staff, or otherwise), even if the admin/applicant happens to
 * supply an email or phone that already belongs to someone. This is a deliberate business rule,
 * not a technical limitation: Vendor accounts are managed exclusively through Vendor
 * List/Management, never through User Management, so there is no "convert this Customer to a
 * Vendor" concept anywhere in this system.
 *
 * Read-only, UX-only preview for the "Add Vendor" form (and the public registration form) — lets
 * the frontend show a clear "this email/phone is already taken" message BEFORE the admin/
 * applicant fills in the rest of the form. Never creates anything; the actual `POST /vendors`/
 * public-register call (`createVendorOwner` below) re-checks independently and is the only place
 * a User/Vendor actually gets created — this is purely advisory, per "frontend checks are UX
 * assistance only, backend is the source of truth."
 */
export async function checkVendorOwnerAvailability(email: string | undefined, phone: string | undefined) {
  if (!email && !phone) {
    throw new ApiError('VALIDATION_ERROR', 'Provide an owner email or mobile number');
  }
  const [byEmail, byPhone] = await Promise.all([
    email ? prisma.user.findFirst({ where: { email, deletedAt: null }, select: { id: true } }) : Promise.resolve(null),
    phone ? prisma.user.findFirst({ where: { phone, deletedAt: null }, select: { id: true } }) : Promise.resolve(null),
  ]);
  const conflicts: ('email' | 'phone')[] = [];
  if (byEmail) conflicts.push('email');
  if (byPhone) conflicts.push('phone');
  return { available: conflicts.length === 0, conflicts };
}

/**
 * Creates the brand-new User who becomes `Vendor.ownerUserId` — reused by both the admin "Add
 * Vendor" flow and the public "Become a Vendor" registration, one implementation, not two.
 * Rejects outright (never reuses, never merges, never silently proceeds) if EITHER the email or
 * the phone already belongs to any existing User — including the case where both belong to the
 * very same existing User (e.g. an existing Customer supplying their own details). This is
 * intentionally stricter than a plain uniqueness check on each field independently: even a
 * partial match on just one identifier is rejected, so there is no path — deliberate or
 * accidental — from an existing account to a Vendor link.
 *
 * The new User is created with only `name`/`email`/`phone` set — no password field exists in
 * this system (auth is OTP + Google only), status defaults to `active`, and holds no roles until
 * `ensureVendorRoleAssigned` (called by the caller, right after this) grants `vendor` — a fresh
 * User can only ever hold that one role at creation time, never `customer` or anything else.
 *
 * Concurrent-duplicate protection is the existing `User.email`/`User.phone` unique constraints
 * plus this codebase's existing global P2002→409 backstop (`errorHandler.ts`), not an
 * application-level check alone — two near-simultaneous submissions for the same identifiers
 * can't both succeed even if both read-checks below raced past each other.
 */
export async function createVendorOwner(email: string | undefined, phone: string | undefined, name: string | undefined): Promise<string> {
  if (!email && !phone) {
    throw new ApiError('VALIDATION_ERROR', 'Provide an owner email or mobile number');
  }
  const [byEmail, byPhone] = await Promise.all([
    email ? prisma.user.findFirst({ where: { email, deletedAt: null }, select: { id: true } }) : Promise.resolve(null),
    phone ? prisma.user.findFirst({ where: { phone, deletedAt: null }, select: { id: true } }) : Promise.resolve(null),
  ]);
  if (byEmail || byPhone) {
    const conflicts: ('email' | 'phone')[] = [];
    if (byEmail) conflicts.push('email');
    if (byPhone) conflicts.push('phone');
    throw new ApiError(
      'CONFLICT',
      'A user with this email or phone already exists. Please use a different email/phone to create this Vendor.',
      { conflicts },
    );
  }
  const created = await prisma.user.create({
    data: { name: name?.trim() || email || phone!, email: email || undefined, phone: phone || undefined },
  });
  return created.id;
}

/**
 * The "Add Vendor → Select Existing User" search — filters out ineligible users server-side
 * (never trust the frontend to have already excluded them): must be active, and must not
 * already own another vendor (`vendorProfile: null`, via the existing back-relation). This is
 * a distinct query from `userService.listUsers` (which the RBAC Users screen needs to show
 * every user regardless of vendor eligibility) — reuses its exact serialization via the
 * exported `serializeUser`, so there's one definition of the User summary shape, not two.
 */
export async function searchEligibleOwnerCandidates(query: string | undefined, page: number, pageSize: number) {
  const where = {
    deletedAt: null,
    status: 'active' as const,
    vendorProfile: null,
    ...(query
      ? {
          OR: [
            { name: { contains: query, mode: 'insensitive' as const } },
            { email: { contains: query, mode: 'insensitive' as const } },
            { phone: { contains: query, mode: 'insensitive' as const } },
          ],
        }
      : {}),
  };
  const [items, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { roles: { include: { role: true } } },
    }),
    prisma.user.count({ where }),
  ]);
  return { items: items.map((user) => serializeUser(user)), total };
}

/**
 * The actual DB insert, shared by `createVendor` and `createMember` so slug and map-location
 * resolution live in one place. Generates the id up front (rather than relying on the schema's
 * `@default(uuid())`) so it's available as `ensureUniqueSlug`'s id-based fallback/placeholder in
 * the same insert. Starts the 14 day documents timer. `db` lets `createMember` run the insert
 * inside its own transaction.
 */
async function buildAndInsertVendor(
  input: VendorCreateInput,
  ownerUserId: string | undefined,
  createdByUserId: string | null,
  status: MemberStatus,
  db: Prisma.TransactionClient = prisma,
) {
  const id = randomUUID();
  const slug = await ensureUniqueSlug(input.businessName || id, id, (candidate) =>
    db.member.findUnique({ where: { slug: candidate } }).then(Boolean),
  );
  const mapLocation = await resolveMapLocationForCreate(input.mapLocationUrl);
  const landmark = resolveLandmark({ input });
  const now = Date.now();
  const vendor = await db.member.create({
    data: {
      ...input,
      ...mapLocation,
      ...landmark,
      id,
      slug,
      ownerUserId,
      status,
      createdByUserId,
      statusChangedAt: new Date(now),
      documentsDueAt: documentsDueAt(new Date(now)),
    } as Prisma.MemberUncheckedCreateInput,
    include: OWNER_INCLUDE,
  });
  return serializeVendor(vendor);
}

/**
 * Vendor creation ALWAYS creates a brand-new owner User — there is no "pick an existing user"
 * path here at all (see `createVendorOwner`'s own doc comment for why). A client-supplied
 * `input.ownerUserId` is deliberately never read/honored by this function, and the admin update
 * schema rejects it, so an owner is never re-linked.
 */
export async function createVendor(input: VendorCreateInput, createdByUserId: string) {
  // Double-submit guard — only short-circuits a genuine resubmission of the SAME payload within
  // the window (same admin, same businessName, AND — whenever an owner identity was submitted —
  // the same owner email/mobile). Scoping this by businessName alone was a real bug: Step 1 of
  // the admin pipeline always POSTs with `businessName` absent (the owner-creation step happens
  // before any business field is filled in — see vendor-pipeline.tsx's `saveUser`), so it's
  // always `null` here. That meant ANY two vendor creations by the same admin within the 10s
  // window collided on `(createdByUserId, businessName: null)` regardless of owner identity —
  // the second submission's real owner (a brand-new one, or a genuinely already-taken email/
  // mobile) was silently discarded and the FIRST vendor was returned instead, before
  // `createVendorOwner`'s own conflict check ever ran. So a duplicate-owner submission never
  // surfaced its intended 409 — it just silently handed back an unrelated vendor.
  const recentDuplicate = await prisma.member.findFirst({
    where: {
      createdByUserId,
      businessName: input.businessName ?? null,
      ...(input.ownerEmail ? { ownerEmail: input.ownerEmail } : {}),
      ...(input.ownerMobile ? { ownerMobile: input.ownerMobile } : {}),
      createdAt: { gte: new Date(Date.now() - DUPLICATE_SUBMIT_WINDOW_MS) },
    },
    orderBy: { createdAt: 'desc' },
    include: OWNER_INCLUDE,
  });
  if (recentDuplicate) return serializeVendor(recentDuplicate);

  // Step 1 of the admin pipeline can be businessName-only OR owner-only (see
  // VendorFieldsSchema's relaxed businessName) — only resolve/create an owner when owner
  // identity was actually given; a businessName-only draft has no owner yet, added on a later step.
  let ownerUserId: string | undefined;
  if (input.ownerEmail || input.ownerMobile) {
    ownerUserId = await createVendorOwner(
      input.ownerEmail,
      input.ownerMobile,
      [input.ownerFirstName, input.ownerLastName].filter(Boolean).join(' ').trim() || input.contactPerson,
    );
    await ensureVendorRoleAssigned(ownerUserId);
  }

  return buildAndInsertVendor(input, ownerUserId, createdByUserId, 'ACTIVE');
}

const EMAIL_TAKEN = 'This email already belongs to another account.';
const MOBILE_TAKEN = 'This mobile number already belongs to another account.';
const OWNER_CONFLICT = 'A user with this email or mobile number already exists.';

/** Maps a User unique-constraint race (P2002 on email or phone) to the same field-specific 409. */
function ownerConflictFromP2002(err: unknown): ApiError | null {
  if (!(err instanceof Prisma.PrismaClientKnownRequestError) || err.code !== 'P2002') return null;
  const target = err.meta?.target;
  const targets = Array.isArray(target) ? target.map(String) : typeof target === 'string' ? [target] : [];
  const fields: Record<string, string> = {};
  if (targets.some((t) => t.includes('email'))) fields.ownerEmail = EMAIL_TAKEN;
  if (targets.some((t) => t.includes('phone'))) fields.ownerMobile = MOBILE_TAKEN;
  if (Object.keys(fields).length === 0) return null;
  return new ApiError('CONFLICT', OWNER_CONFLICT, { fields });
}

/**
 * The Add member form. Staff create every member (decision D9). A brand-new owner login is
 * always created, status is ACTIVE from the first second, and the 14 day documents timer starts
 * here. The owner User, the member role grant and the Member row commit in one transaction; the
 * welcome notice goes out once, after commit, and `welcomeSentAt` records a delivered notice.
 * A taken email or mobile returns 409 naming the field, never the account that holds it.
 */
export async function createMember(
  input: Omit<MemberCreateInput, 'businessName'> & { businessName?: string },
  createdByUserId: string,
) {
  const availability = await checkVendorOwnerAvailability(input.ownerEmail, input.ownerMobile);
  if (!availability.available) {
    const fields: Record<string, string> = {};
    if (availability.conflicts.includes('email')) fields.ownerEmail = EMAIL_TAKEN;
    if (availability.conflicts.includes('phone')) fields.ownerMobile = MOBILE_TAKEN;
    throw new ApiError('CONFLICT', OWNER_CONFLICT, { fields });
  }

  const ownerName = `${input.ownerFirstName} ${input.ownerLastName}`.trim();
  let member: Awaited<ReturnType<typeof buildAndInsertVendor>>;
  try {
    member = await prisma.$transaction(async (tx) => {
      const owner = await tx.user.create({
        data: { name: ownerName, email: input.ownerEmail, phone: input.ownerMobile },
      });
      const memberRole = await tx.role.findUnique({ where: { key: ROLE_KEYS.member } });
      if (!memberRole) throw new ApiError('SERVER_ERROR', 'The vendor role is missing. Run the seed.');
      await tx.userRole.upsert({
        where: { userId_roleId: { userId: owner.id, roleId: memberRole.id } },
        update: {},
        create: { userId: owner.id, roleId: memberRole.id },
      });
      return buildAndInsertVendor(
        {
          businessName: input.businessName,
          ownerFirstName: input.ownerFirstName,
          ownerLastName: input.ownerLastName,
          ownerEmail: input.ownerEmail,
          ownerMobile: input.ownerMobile,
          businessEmail: input.ownerEmail,
          businessPhone: input.ownerMobile,
          contactPerson: ownerName,
        },
        owner.id,
        createdByUserId,
        'ACTIVE',
        tx,
      );
    });
  } catch (err) {
    throw ownerConflictFromP2002(err) ?? err;
  }

  const notice = await sendMemberNotice('WELCOME', { name: ownerName, email: input.ownerEmail, phone: input.ownerMobile });
  if (!notice.email && !notice.sms) return member;
  const welcomeSentAt = new Date();
  try {
    await prisma.member.update({ where: { id: member.id }, data: { welcomeSentAt } });
  } catch (err) {
    console.error({ err, context: 'recording welcomeSentAt failed', memberId: member.id });
    return member;
  }
  return { ...member, welcomeSentAt };
}

/**
 * Super Admin "Create user" with the Vendor role. Reuses `createMember` (one transaction: owner
 * User + Vendor role grant + Vendor row, duplicate email/phone rejected with a field-named 409,
 * welcome notice after commit), so the new account is immediately a normal Vendor: listed in
 * User Management AND All Vendors, with the business details still to be completed on its page.
 * A Vendor needs both an email and a mobile number (the same rule as Add Vendor); the single
 * "Name" box is split into first / last name for the owner record.
 */
export async function createVendorUser(
  input: { name: string; email?: string; phone?: string },
  createdByUserId: string,
) {
  if (!input.email || !input.phone) {
    throw new ApiError('VALIDATION_ERROR', 'A vendor needs both an email and a phone number.', {
      fields: {
        ...(input.email ? {} : { email: 'Email is required for a vendor.' }),
        ...(input.phone ? {} : { phone: 'Phone is required for a vendor.' }),
      },
    });
  }
  const [firstName, ...rest] = input.name.trim().split(/\s+/);
  const member = await createMember(
    { ownerFirstName: firstName, ownerLastName: rest.join(' '), ownerEmail: input.email, ownerMobile: input.phone },
    createdByUserId,
  );
  if (!member.ownerUserId) throw new ApiError('SERVER_ERROR', 'The vendor account could not be linked to its user.');
  return { member, user: await getUserOrThrow(member.ownerUserId) };
}

/**
 * A Vendor's owner is a real `User` row — editing "Member User" must update that SAME linked
 * account's actual name/email/phone (the identity it logs in with), never just the Vendor row's
 * own `ownerFirstName`/`ownerLastName`/`ownerEmail`/`ownerMobile` display columns in isolation
 * (those exist for display/snapshot purposes, kept in sync here, never the source of truth for
 * login). Deliberately implemented here, not via `userService.updateUser` — that function (and
 * its `PATCH /rbac/users/:id` route) is the general Users-screen surface, which explicitly
 * excludes every vendor-owner account by design (see user.service.ts#listUsers's own doc
 * comment: "a Vendor's owner User is managed exclusively through Vendor List/Management").
 *
 * `ownerMobile` arrives already normalized (`vendorPhoneSchema`'s own `normalizeIdentifier`
 * transform in vendor.schema.ts) — no second normalization needed here. The duplicate check
 * mirrors `createVendorOwner`'s exact pattern (email/phone uniqueness across `User`), excluding
 * the owner's own current row so re-saving their own unchanged email/phone is never a false
 * conflict.
 */
async function syncOwnerUserFromVendorFields(
  ownerUserId: string,
  input: VendorUpdateInput,
  currentNames: { firstName: string | null; lastName: string | null },
) {
  const touchesOwnerIdentity =
    'ownerFirstName' in input || 'ownerLastName' in input || 'ownerEmail' in input || 'ownerMobile' in input;
  if (!touchesOwnerIdentity) return;

  const email = input.ownerEmail || undefined;
  const phone = input.ownerMobile || undefined;

  if (email || phone) {
    const [byEmail, byPhone] = await Promise.all([
      email ? prisma.user.findFirst({ where: { email, deletedAt: null, id: { not: ownerUserId } }, select: { id: true } }) : Promise.resolve(null),
      phone ? prisma.user.findFirst({ where: { phone, deletedAt: null, id: { not: ownerUserId } }, select: { id: true } }) : Promise.resolve(null),
    ]);
    if (byEmail || byPhone) {
      const conflicts: ('email' | 'phone')[] = [];
      if (byEmail) conflicts.push('email');
      if (byPhone) conflicts.push('phone');
      throw new ApiError('CONFLICT', 'A user with this email or phone already exists.', { conflicts });
    }
  }

  const owner = await prisma.user.findUnique({ where: { id: ownerUserId }, select: { name: true, email: true, phone: true } });
  if (!owner) return;

  const firstName = 'ownerFirstName' in input ? input.ownerFirstName ?? '' : currentNames.firstName ?? '';
  const lastName = 'ownerLastName' in input ? input.ownerLastName ?? '' : currentNames.lastName ?? '';
  // Only rebuild the User's name when a name field was actually edited — an email- or phone-only
  // edit must never rewrite the name from the Vendor's own display snapshot.
  const nameEdited = 'ownerFirstName' in input || 'ownerLastName' in input;
  const nextName = nameEdited ? [firstName, lastName].map((part) => part.trim()).filter(Boolean).join(' ') : undefined;

  const nextEmail = 'ownerEmail' in input ? (email ?? null) : owner.email;
  const nextPhone = 'ownerMobile' in input ? (phone ?? null) : owner.phone;
  if (!nextEmail && !nextPhone) {
    throw new ApiError('VALIDATION_ERROR', 'The member user needs at least one of email or mobile — clearing both is not allowed.');
  }

  await prisma.user.update({
    where: { id: ownerUserId },
    data: {
      ...(nextName ? { name: nextName } : {}),
      ...('ownerEmail' in input ? { email: email ?? null } : {}),
      ...('ownerMobile' in input ? { phone: phone ?? null } : {}),
    },
  });
}

export async function updateVendor(id: string, input: VendorUpdateInput) {
  const existing = await getVendorOrThrow(id);
  if (existing.ownerUserId) {
    await syncOwnerUserFromVendorFields(existing.ownerUserId, input, {
      firstName: existing.ownerFirstName,
      lastName: existing.ownerLastName,
    });
  }
  // The admin-create pipeline's Step 1 persists a Vendor before any businessName is known (see
  // createVendor above), so its slug starts out id-derived rather than name-derived. The FIRST
  // time a real businessName arrives via update, upgrade the slug to reflect it — but never
  // again after that, so a vendor's public `/vendor/:slug` URL never unexpectedly changes once
  // it's been derived from a real name.
  const data: Prisma.MemberUncheckedUpdateInput = { ...input } as Prisma.MemberUncheckedUpdateInput;
  if (
    !('contactPerson' in input) &&
    ('ownerFirstName' in input || 'ownerLastName' in input)
  ) {
    const firstName = input.ownerFirstName ?? existing.ownerFirstName ?? '';
    const lastName = input.ownerLastName ?? existing.ownerLastName ?? '';
    data.contactPerson = [firstName, lastName].map((part) => part.trim()).filter(Boolean).join(' ');
  }
  if (!existing.businessName && input.businessName) {
    data.slug = await ensureUniqueSlug(input.businessName, id, (candidate) =>
      prisma.member.findUnique({ where: { slug: candidate } }).then((v) => Boolean(v) && v!.id !== id),
    );
  }
  const mapUpdate = await resolveMapLocationForUpdate(input, existing.mapLocationUrl);
  Object.assign(data, mapUpdate, resolveLandmark({ input }));
  const vendor = await prisma.member.update({
    where: { id },
    data,
    include: OWNER_INCLUDE,
  });
  return serializeVendor(vendor);
}

// ─── Vendor: self-service surface ────────────────────────────────────────────

/** Never throws — callers decide whether "no vendor yet" means 404 or "show onboarding." */
export async function getVendorByOwnerUserId(ownerUserId: string) {
  const vendor = await prisma.member.findUnique({
    where: { ownerUserId },
    include: { _count: { select: { branches: true } }, ...VENDOR_MEDIA_INCLUDE },
  });
  return vendor ? withSafeDocuments(vendor) : null;
}

/** The one choke point every `/vendors/me/*` self-service route resolves ownership through —
 *  a suspended member's token must stop authorizing portal access the moment suspension is
 *  committed, not just at next login, and this is where that's enforced: every self-service
 *  request re-reads the Vendor's live `status` here, so a token issued before suspension is
 *  rejected on its very next use, with no separate revocation step needed. Admin-on-behalf
 *  routes (`/vendors/:vendorId/*`) never call this — an admin's own access is never gated by a
 *  member's suspension (see this function's own callers). */
export async function getMyVendorOrThrow(ownerUserId: string) {
  const vendor = await getVendorByOwnerUserId(ownerUserId);
  if (!vendor) throw new ApiError('NOT_FOUND', 'Complete your business profile first');
  if (vendor.status === 'SUSPENDED') {
    throw new ApiError('FORBIDDEN', 'Your member account is suspended. Please contact support.');
  }
  return vendor;
}

export async function updateSelfVendor(ownerUserId: string, input: VendorSelfUpdateInput) {
  const vendor = await getMyVendorOrThrow(ownerUserId);
  // The vendor edits their own owner name/email/phone: keep the login User in step, exactly as the
  // admin edit does (same function, same duplicate checks), so every screen shows the same values.
  await syncOwnerUserFromVendorFields(ownerUserId, input, {
    firstName: vendor.ownerFirstName,
    lastName: vendor.ownerLastName,
  });
  const touchesKyc = KYC_RELEVANT_FIELDS.some((field) => field in input);
  const data: VendorSelfUpdateInput & { kycStatus?: KycStatus; kycRejectionReason?: string | null } = { ...input };
  if (touchesKyc && vendor.kycStatus === 'REJECTED') {
    data.kycStatus = 'PENDING';
    data.kycRejectionReason = null;
  }
  const mapUpdate = await resolveMapLocationForUpdate(input, vendor.mapLocationUrl);
  Object.assign(data, mapUpdate, resolveLandmark({ input }));
  const updated = await prisma.member.update({
    where: { id: vendor.id },
    data: data as Prisma.MemberUncheckedUpdateInput,
    include: VENDOR_MEDIA_INCLUDE,
  });
  return withSafeDocuments(updated);
}

/**
 * Mirrors the admin onboarding pipeline's steps 1-6 one-to-one (step 7, Review, is a summary
 * of these — not its own data section). Drives both the self-service "Profile Completion"
 * checklist and the pipeline's step lock/unlock state, so there is exactly one definition of
 * "is this section done" for the whole Vendor feature.
 */
const COMPLETION_SECTIONS: { key: string; label: string; check: (v: Record<string, unknown>) => boolean }[] = [
  { key: 'user', label: 'Vendor User', check: (v) => Boolean(v.ownerUserId) },
  { key: 'business', label: 'Business Information', check: (v) => Boolean(v.businessName && v.businessEmail && v.businessPhone) },
  { key: 'owner', label: 'Owner Information', check: (v) => Boolean(v.ownerFirstName && v.ownerLastName && v.ownerMobile && v.ownerEmail) },
  { key: 'address', label: 'Address', check: (v) => Boolean(v.address && v.city && v.state && v.pincode && v.latitude != null && v.longitude != null) },
  { key: 'kyc', label: 'KYC & Documents', check: (v) => Array.isArray(v.documents) && (v.documents as unknown[]).length > 0 },
  { key: 'bank', label: 'Bank Information', check: (v) => Boolean(v.bankAccountHolder && v.bankAccountNumber && v.bankIfsc) },
];

export function computeProfileCompletion(vendor: Record<string, unknown>) {
  const sections = COMPLETION_SECTIONS.map((s) => ({ key: s.key, label: s.label, complete: s.check(vendor) }));
  const percent = Math.round((sections.filter((s) => s.complete).length / sections.length) * 100);
  return { percent, sections };
}

// ─── Cross-vendor admin listings (for the sidebar's standalone Branches/Deals pages) ─────────

export async function listAllBranches(opts: { page: number; pageSize: number; search?: string }) {
  const where = opts.search
    ? {
        OR: [
          { name: { contains: opts.search, mode: 'insensitive' as const } },
          { vendor: { businessName: { contains: opts.search, mode: 'insensitive' as const } } },
        ],
      }
    : {};
  const [items, total] = await Promise.all([
    prisma.branch.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (opts.page - 1) * opts.pageSize,
      take: opts.pageSize,
      include: { vendor: { select: { id: true, businessName: true } }, _count: { select: { deals: true } } },
    }),
    prisma.branch.count({ where }),
  ]);
  return { items, total };
}

/** Same "is this deal eligible to go public" bar as `catalog.service.ts`'s `VISIBLE_DEAL_WHERE`
 *  (duplicated as a plain boolean check, not imported, to avoid a cross-service module
 *  dependency for four conditions) — used only to LABEL each row for the admin (e.g. the Home
 *  Hero slide picker's "X/5 eligible" indicator), never to filter what an admin can see. */
function isDealPubliclyEligible(deal: { status: string; vendor: { status: string }; branch: { isActive: boolean } }): boolean {
  return deal.status === 'ACTIVE' && deal.vendor.status === 'ACTIVE' && deal.branch.isActive;
}

export async function listAllDeals(opts: { page: number; pageSize: number; search?: string; state?: string }) {
  const where = {
    ...(opts.state ? { branch: { is: { state: opts.state } } } : {}),
    ...(opts.search
      ? {
          OR: [
            { title: { contains: opts.search, mode: 'insensitive' as const } },
            { vendor: { businessName: { contains: opts.search, mode: 'insensitive' as const } } },
            { branch: { name: { contains: opts.search, mode: 'insensitive' as const } } },
          ],
        }
      : {}),
  };
  const [items, total] = await Promise.all([
    prisma.deal.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (opts.page - 1) * opts.pageSize,
      take: opts.pageSize,
      include: {
        vendor: { select: { id: true, businessName: true, status: true } },
        branch: { select: { id: true, name: true, state: true, isActive: true } },
        // Packages and media for the "From ₹X" summary and the thumbnail.
        category: { select: { id: true, name: true } },
        subcategory: { select: { id: true, name: true } },
        packages: { orderBy: [{ sortOrder: 'asc' as const }, { durationMinutes: 'asc' as const }] },
        mediaImages: { orderBy: [{ isPrimary: 'desc' as const }, { sortOrder: 'asc' as const }] },
      },
    }),
    prisma.deal.count({ where }),
  ]);
  return { items: items.map((d) => ({ ...d, eligible: isDealPubliclyEligible(d) })), total };
}

export async function listAllTherapists(opts: { page: number; pageSize: number; search?: string }) {
  const where = opts.search
    ? {
        OR: [
          { personName: { contains: opts.search, mode: 'insensitive' as const } },
          { therapistType: { contains: opts.search, mode: 'insensitive' as const } },
          { vendor: { businessName: { contains: opts.search, mode: 'insensitive' as const } } },
        ],
      }
    : {};
  const [items, total] = await Promise.all([
    prisma.therapist.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (opts.page - 1) * opts.pageSize,
      take: opts.pageSize,
      include: {
        vendor: { select: { id: true, businessName: true } },
        branch: { select: { id: true, name: true } },
        _count: { select: { packages: true } },
      },
    }),
    prisma.therapist.count({ where }),
  ]);
  return { items, total };
}

// ─── Branch (shared by admin `:vendorId` path and self-derived vendorId) ─────

/** Every branch of a member, newest first, with its deal count. Any branch can hold deals and
 *  therapists of any active category (D10: no category grants). */
export async function listBranches(vendorId: string) {
  return prisma.branch.findMany({
    where: { vendorId },
    orderBy: { createdAt: 'desc' },
    include: { _count: { select: { deals: true } } },
  });
}

/** 404 if the branch doesn't exist at all; 403 if it exists but belongs to a different vendor. */
export async function getBranchScopedOrThrow(vendorId: string, branchId: string) {
  const branch = await prisma.branch.findUnique({ where: { id: branchId } });
  if (!branch) throw new ApiError('NOT_FOUND', 'Branch not found');
  if (branch.vendorId !== vendorId) throw new ApiError('FORBIDDEN', 'This branch does not belong to your vendor');
  return branch;
}

export async function createBranch(vendorId: string, input: BranchCreateInput) {
  await getVendorOrThrow(vendorId);
  const mapLocation = await resolveMapLocationForCreate(input.mapLocationUrl);
  // No mapLocationUrl was given at all (or it resolved to nothing usable) — fall back to
  // geocoding the address fields themselves (ST-59) rather than creating a branch the Location
  // radius search can never find.
  const geocoded = mapLocation.latitude === undefined ? await geocodeBranchAddressFallback(input) : null;
  return prisma.branch.create({
    data: { ...input, ...mapLocation, ...(geocoded ?? {}), vendorId } as Prisma.BranchUncheckedCreateInput,
  });
}

export async function updateBranch(vendorId: string, branchId: string, input: BranchUpdateInput) {
  const existing = await getBranchScopedOrThrow(vendorId, branchId);
  const data: Prisma.BranchUncheckedUpdateInput = { ...input } as Prisma.BranchUncheckedUpdateInput;
  const mapLocation = await resolveMapLocationForUpdate(input, existing.mapLocationUrl);
  Object.assign(data, mapLocation);
  // Only when this update didn't just resolve a fresh mapLocationUrl AND the branch still has no
  // coordinates at all (ST-59) — never re-geocode a branch that already has coordinates just
  // because an unrelated field changed.
  if (mapLocation.latitude === undefined && existing.latitude == null) {
    const geocoded = await geocodeBranchAddressFallback({
      address: input.address ?? existing.address,
      addressLine2: input.addressLine2 ?? existing.addressLine2,
      city: input.city ?? existing.city,
      state: input.state ?? existing.state,
      pincode: input.pincode ?? existing.pincode,
    });
    if (geocoded) Object.assign(data, geocoded);
  }
  return prisma.branch.update({ where: { id: branchId }, data });
}

export async function setBranchStatus(vendorId: string, branchId: string, isActive: boolean) {
  await getBranchScopedOrThrow(vendorId, branchId);
  return prisma.branch.update({ where: { id: branchId }, data: { isActive } });
}

// ─── Therapist (shared by self-derived vendorId, mirrors Branch's scoping pattern) ───────────

/** Same "declared outside the `as const` object" reasoning as DEAL_IMAGE_ORDER_BY — used only by
 *  the actual list/detail reads below, not by getTherapistScopedOrThrow (a pure ownership check,
 *  called from every therapist-nested mutation, where the extra join would be dead weight). */
const THERAPIST_IMAGE_ORDER_BY: Prisma.TherapistImageOrderByWithRelationInput[] = [
  { isPrimary: 'desc' },
  { sortOrder: 'asc' },
];
const THERAPIST_MEDIA_INCLUDE = {
  mediaImages: { orderBy: THERAPIST_IMAGE_ORDER_BY },
  mediaVideo: true,
} as const;

export async function listTherapists(vendorId: string, branchId: string) {
  await getBranchScopedOrThrow(vendorId, branchId);
  return prisma.therapist.findMany({ where: { branchId }, orderBy: { createdAt: 'desc' }, include: THERAPIST_MEDIA_INCLUDE });
}

/**
 * All therapists for a vendor (active AND inactive — unlike the self-service/public reads,
 * admin should see the full picture), across every branch, for the admin vendor detail page.
 * No ownership-resolution needed: the `members:view` permission check on the route is the gate.
 */
export async function listVendorTherapistsForAdmin(vendorId: string) {
  return prisma.therapist.findMany({
    where: { vendorId },
    include: { branch: { select: { id: true, name: true } }, ...THERAPIST_MEDIA_INCLUDE },
    orderBy: { createdAt: 'desc' },
  });
}

/** 404 if the therapist doesn't exist at all; FORBIDDEN if it exists but belongs to a different
 *  vendor — same discipline as getBranchScopedOrThrow/getDealScopedOrThrow. */
export async function getTherapistScopedOrThrow(vendorId: string, therapistId: string) {
  const therapist = await prisma.therapist.findUnique({ where: { id: therapistId } });
  if (!therapist) throw new ApiError('NOT_FOUND', 'Therapist not found');
  if (therapist.vendorId !== vendorId) throw new ApiError('FORBIDDEN', 'This therapist does not belong to your vendor');
  return therapist;
}

/** Every id in `therapistIds` must be a real Therapist belonging to this exact vendor AND
 *  branch — a Deal can only link therapists who actually work at the same branch it belongs to
 *  (mirrors getBranchScopedOrThrow/getTherapistScopedOrThrow's vendor/branch discipline). This is
 *  the real security boundary for Deal<->Therapist linking; the frontend's branch-filtered
 *  therapist picker is UX only. No-op for an empty list. */
export async function assertTherapistsBelongToBranch(vendorId: string, branchId: string, therapistIds: string[]) {
  if (therapistIds.length === 0) return;
  const uniqueIds = [...new Set(therapistIds)];
  const therapists = await prisma.therapist.findMany({
    where: { id: { in: uniqueIds } },
    select: { id: true, vendorId: true, branchId: true },
  });
  const byId = new Map(therapists.map((t) => [t.id, t]));
  for (const id of uniqueIds) {
    const therapist = byId.get(id);
    if (!therapist) throw new ApiError('VALIDATION_ERROR', `Therapist ${id} does not exist`);
    if (therapist.vendorId !== vendorId || therapist.branchId !== branchId) {
      throw new ApiError('VALIDATION_ERROR', `Therapist ${id} does not belong to this branch`);
    }
  }
}

/** A rapid double-click/double-submit sends two near-identical create requests before the
 *  first one's response reaches the frontend's own submit-guard — deliberately NOT solved with
 *  a DB `@@unique` on `(vendorId, branchId, therapistType, personName)`, since two different real
 *  people can legitimately share a name at the same branch, and that would permanently reject a
 *  legitimate second therapist, not just the accidental duplicate. Instead: if an identical
 *  request created a row in the last 10 seconds, treat this as the same submission and return
 *  that row rather than creating another — mirrors payment.service.ts's own
 *  find-recent-then-reuse idempotency pattern rather than inventing a new mechanism. */
const DUPLICATE_SUBMIT_WINDOW_MS = 10_000;

export async function createTherapist(vendorId: string, branchId: string, input: TherapistCreateInput) {
  await getBranchScopedOrThrow(vendorId, branchId);
  const recentDuplicate = await prisma.therapist.findFirst({
    where: {
      vendorId,
      branchId,
      therapistType: input.therapistType,
      personName: input.personName,
      createdAt: { gte: new Date(Date.now() - DUPLICATE_SUBMIT_WINDOW_MS) },
    },
    orderBy: { createdAt: 'desc' },
    include: THERAPIST_MEDIA_INCLUDE,
  });
  if (recentDuplicate) return recentDuplicate;
  // D10: categories are open to every member; only the THERAPY type is checked.
  if (input.specializationCategoryId) await assertCategoryOfType(input.specializationCategoryId, 'THERAPY');
  const id = randomUUID();
  const slug = await ensureUniqueSlug(input.personName || id, id, (candidate) =>
    prisma.therapist.findUnique({ where: { slug: candidate } }).then(Boolean),
  );
  return prisma.therapist.create({
    data: {
      ...input,
      ...('bio' in input ? { bio: sanitizeRichText(input.bio) } : {}),
      id,
      slug,
      vendorId,
      branchId,
    } as Prisma.TherapistUncheckedCreateInput,
    include: THERAPIST_MEDIA_INCLUDE,
  });
}

export async function updateTherapist(vendorId: string, therapistId: string, input: TherapistUpdateInput) {
  await getTherapistScopedOrThrow(vendorId, therapistId);
  if (input.specializationCategoryId) await assertCategoryOfType(input.specializationCategoryId, 'THERAPY');
  return prisma.therapist.update({
    where: { id: therapistId },
    // `bio` is a `<sky-rich-text-editor>`-backed field — sanitized server-side before it ever
    // reaches Prisma (`TherapistUpdateSchema` only validates its plain-text length, see
    // `richTextField` in common.schema.ts). `null` (not `undefined`) when cleared, so an update
    // can actually clear it, not merely leave it untouched.
    data: { ...input, ...('bio' in input ? { bio: sanitizeRichText(input.bio) } : {}) } as Prisma.TherapistUncheckedUpdateInput,
    include: THERAPIST_MEDIA_INCLUDE,
  });
}

/** Soft-disable — the everyday way to take a Therapist off the storefront without losing the row. */
export async function setTherapistStatus(vendorId: string, therapistId: string, isActive: boolean) {
  await getTherapistScopedOrThrow(vendorId, therapistId);
  return prisma.therapist.update({ where: { id: therapistId }, data: { isActive } });
}

/** Superadmin-only hard delete. `CartItem`/`OrderItem`'s `therapist` relation has no `onDelete`
 *  (Postgres default = restrict), so a Therapist currently sitting in any real order or active
 *  cart can never be hard-deleted — Postgres itself blocks it with a clean P2003, translated here
 *  to a specific CONFLICT (never silently orphans a historical order line). */
export async function deleteTherapist(vendorId: string, therapistId: string) {
  await getTherapistScopedOrThrow(vendorId, therapistId);
  try {
    await prisma.therapist.delete({ where: { id: therapistId } });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2003') {
      throw new ApiError('CONFLICT', 'Cannot delete this therapist because it has existing orders or carts referencing it. Deactivate it instead.');
    }
    throw err;
  }
}

// ─── TherapistPackage (a therapist's own duration/price menu — independent of any Deal) ──

export async function listTherapistPackages(vendorId: string, therapistId: string) {
  await getTherapistScopedOrThrow(vendorId, therapistId);
  return prisma.therapistPackage.findMany({
    where: { therapistId },
    orderBy: [{ sortOrder: 'asc' }, { durationMinutes: 'asc' }],
  });
}

/** 404 if the package doesn't exist; FORBIDDEN if it exists but its therapist doesn't belong to
 *  the caller's vendor OR belongs to a different therapist than the route's own :therapistId —
 *  same discipline as getTherapistScopedOrThrow. */
async function getTherapistPackageScopedOrThrow(vendorId: string, therapistId: string, packageId: string) {
  await getTherapistScopedOrThrow(vendorId, therapistId);
  const pkg = await prisma.therapistPackage.findUnique({ where: { id: packageId } });
  if (!pkg) throw new ApiError('NOT_FOUND', 'Package not found');
  if (pkg.therapistId !== therapistId) throw new ApiError('FORBIDDEN', 'This package does not belong to this therapist');
  return pkg;
}

export async function createTherapistPackage(vendorId: string, therapistId: string, input: TherapistPackageCreateInput) {
  await getTherapistScopedOrThrow(vendorId, therapistId);
  try {
    return await prisma.therapistPackage.create({
      data: { ...input, therapistId } as Prisma.TherapistPackageUncheckedCreateInput,
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new ApiError('CONFLICT', 'This therapist already has a package for this duration');
    }
    throw err;
  }
}

export async function updateTherapistPackage(
  vendorId: string,
  therapistId: string,
  packageId: string,
  input: TherapistPackageUpdateInput,
) {
  await getTherapistPackageScopedOrThrow(vendorId, therapistId, packageId);
  try {
    return await prisma.therapistPackage.update({
      where: { id: packageId },
      data: input as Prisma.TherapistPackageUncheckedUpdateInput,
    });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new ApiError('CONFLICT', 'This therapist already has a package for this duration');
    }
    throw err;
  }
}

/** Real delete (unlike Therapist) — see TherapistPackage's own schema doc comment for why this
 *  is safe: CartItem/OrderItem never reference this row by id at read time, only a nullable
 *  traceability pointer, and its price/duration are already immutably snapshotted at cart/order
 *  time. */
export async function deleteTherapistPackage(vendorId: string, therapistId: string, packageId: string) {
  await getTherapistPackageScopedOrThrow(vendorId, therapistId, packageId);
  await prisma.therapistPackage.delete({ where: { id: packageId } });
}

// ─── Therapist media (shared upload system — see media.service.ts's doc comment; ownership
// stays here, mechanics live there, same layering as Deal media above) ───────────────────

export async function addTherapistImage(vendorId: string, therapistId: string, file: MediaFile) {
  await getTherapistScopedOrThrow(vendorId, therapistId);
  return mediaService.addImage('therapist', therapistId, file);
}

export async function deleteTherapistImage(vendorId: string, therapistId: string, imageId: string) {
  await getTherapistScopedOrThrow(vendorId, therapistId);
  return mediaService.deleteImage('therapist', therapistId, imageId);
}

export async function reorderTherapistImages(vendorId: string, therapistId: string, orderedImageIds: string[]) {
  await getTherapistScopedOrThrow(vendorId, therapistId);
  return mediaService.reorderImages('therapist', therapistId, orderedImageIds);
}

export async function setTherapistPrimaryImage(vendorId: string, therapistId: string, imageId: string) {
  await getTherapistScopedOrThrow(vendorId, therapistId);
  return mediaService.setPrimaryImage('therapist', therapistId, imageId);
}

export async function replaceTherapistVideo(vendorId: string, therapistId: string, file: MediaFile) {
  await getTherapistScopedOrThrow(vendorId, therapistId);
  return mediaService.replaceVideo('therapist', therapistId, file);
}

export async function deleteTherapistVideo(vendorId: string, therapistId: string) {
  await getTherapistScopedOrThrow(vendorId, therapistId);
  return mediaService.deleteVideo('therapist', therapistId);
}

// ─── Customers (derived from Order — no dedicated table) ─────────────────────

/** Distinct orders and distinct customers with at least one order line from this member, for the
 *  member page header (P10-49). Same rows as `listMyCustomers`, so the numbers match that list.
 *  Two COUNT queries: no rows are loaded, whatever the member's order history. */
export async function getMemberSalesCounts(vendorId: string): Promise<{ orderCount: number; customerCount: number }> {
  const hasMemberLine = { items: { some: { vendorId } } };
  const [orderCount, customerCount] = await Promise.all([
    prisma.order.count({ where: hasMemberLine }),
    prisma.user.count({ where: { orders: { some: hasMemberLine } } }),
  ]);
  return { orderCount, customerCount };
}

/** Order statuses that make a member's customer "open" (D19): paid and not yet completed. */
const OPEN_ORDER_STATUSES: ReadonlySet<string> = new Set(['CONFIRMED']);

/**
 * Distinct customers with at least one order line from this member, for the Customers screens.
 * Grouped off the existing OrderItem rows (OrderItem.vendorId, so a multi-member order still
 * counts for every member on it), then the distinct-customer list is sorted by latest order,
 * paged and joined to each User's display fields.
 *
 * Per customer: `orderCount` (distinct orders, not lines), `lastActivityAt` (latest order date),
 * `city` (shipping city of the latest order that has one), `hasOpenOrder` (a CONFIRMED order).
 * `contact: 'open-orders'` (the member's own view, D19) returns phone and email only while
 * `hasOpenOrder`; `contact: 'full'` (staff, D12) always returns them.
 */
export async function listMyCustomers(
  vendorId: string,
  opts: { page: number; pageSize: number; contact: 'open-orders' | 'full' },
) {
  const vendorOrderItems = await prisma.orderItem.findMany({
    where: { vendorId },
    select: { orderId: true, order: { select: { customerId: true, createdAt: true, status: true, shippingCity: true } } },
  });

  const distinctOrders = new Map<string, (typeof vendorOrderItems)[number]['order']>();
  for (const item of vendorOrderItems) {
    if (!distinctOrders.has(item.orderId)) distinctOrders.set(item.orderId, item.order);
  }

  type Group = { count: number; lastActivityAt: Date; city: string | null; cityAt: Date | null; hasOpenOrder: boolean };
  const groups = new Map<string, Group>();
  for (const order of distinctOrders.values()) {
    const g = groups.get(order.customerId) ?? { count: 0, lastActivityAt: order.createdAt, city: null, cityAt: null, hasOpenOrder: false };
    g.count += 1;
    if (order.createdAt > g.lastActivityAt) g.lastActivityAt = order.createdAt;
    if (order.shippingCity && (!g.cityAt || order.createdAt > g.cityAt)) {
      g.city = order.shippingCity;
      g.cityAt = order.createdAt;
    }
    if (OPEN_ORDER_STATUSES.has(order.status)) g.hasOpenOrder = true;
    groups.set(order.customerId, g);
  }

  const total = groups.size;
  const ranked = Array.from(groups.entries()).sort(([, a], [, b]) => b.lastActivityAt.getTime() - a.lastActivityAt.getTime());
  const page = ranked.slice((opts.page - 1) * opts.pageSize, opts.page * opts.pageSize);

  const users = await prisma.user.findMany({
    where: { id: { in: page.map(([customerId]) => customerId) } },
    select: { id: true, name: true, phone: true, email: true },
  });
  const userById = new Map(users.map((u) => [u.id, u]));

  const items = page.map(([customerId, g]) => {
    const user = userById.get(customerId);
    const showContact = opts.contact === 'full' || g.hasOpenOrder;
    return {
      id: customerId,
      name: user?.name ?? null,
      city: g.city,
      orderCount: g.count,
      lastActivityAt: g.lastActivityAt,
      hasOpenOrder: g.hasOpenOrder,
      phone: showContact ? (user?.phone ?? null) : null,
      email: showContact ? (user?.email ?? null) : null,
    };
  });

  return { items, total };
}

/** An Order only ever reaches CONFIRMED/COMPLETED via a verified payment — same "money actually
 *  received" definition as `customer.service.ts#loadOrderStats`/`settlement.service.ts#
 *  customerPaymentsWhere` (never a separate/invented "confirmed" rule), just filtered additionally
 *  to this vendor's own line items (`items: { some: { vendorId } }`, not `Order.vendorId` —
 *  same multi-vendor-safe join every vendor-scoped query in this file uses). */
const CONFIRMED_PAYMENT_ORDER_STATUSES: OrderStatus[] = ['CONFIRMED', 'COMPLETED'];

/**
 * Member-scoped single-customer lookup for the vendor-facing Customer Detail page. 404s (never
 * confirms existence) unless at least one Order actually links this `customerId` to the caller's
 * own vendor via `items: { some: { vendorId } }` — same "404 not 403, never confirm existence of
 * someone else's data" discipline as `order.service.ts#getMyOrderOrThrow`. `totalOrders`/
 * `confirmedPaymentsTotal` are each a single aggregate query over that same vendor-scoped
 * `Order` set — `confirmedPaymentsTotal` sums the whole `Order.total` (not just this vendor's
 * line items), matching how `loadOrderStats`/`customerPaymentsWhere` already treat a
 * multi-vendor order's total.
 */
export async function getMyCustomerOrThrow(callerUserId: string, customerId: string) {
  const vendor = await getVendorByOwnerUserId(callerUserId);
  if (!vendor) throw new ApiError('NOT_FOUND', 'Customer not found');

  const scopeWhere = { customerId, items: { some: { vendorId: vendor.id } } };
  const [totalOrders, confirmed] = await Promise.all([
    prisma.order.count({ where: scopeWhere }),
    prisma.order.aggregate({
      where: { ...scopeWhere, status: { in: CONFIRMED_PAYMENT_ORDER_STATUSES } },
      _sum: { total: true },
    }),
  ]);
  if (totalOrders === 0) throw new ApiError('NOT_FOUND', 'Customer not found');

  const customer = await prisma.user.findUnique({
    where: { id: customerId },
    select: { id: true, name: true, phone: true, email: true },
  });
  if (!customer) throw new ApiError('NOT_FOUND', 'Customer not found');

  return {
    id: customer.id,
    name: customer.name,
    phone: customer.phone,
    email: customer.email,
    totalOrders,
    confirmedPaymentsTotal: Number(confirmed._sum.total ?? 0),
  };
}

// ─── Vendor media (shared upload system — see media.service.ts's doc comment; ownership here
// is just "does this Vendor exist" — the self-service route already resolves its own vendorId
// via getMyVendorOrThrow before calling these, and the admin route can manage any vendor) ────

/** A vendor's business logo is a single image, not a gallery — a vendor-specific cap of 1,
 *  tighter than the shared `MAX_IMAGES_PER_ENTITY` ceiling every other entity (Deal/Product/
 *  Therapist) still uses. Enforced here, not in the shared `media.service.ts`, so this stays a
 *  Vendor-only rule rather than narrowing every entity's gallery. The frontend's `MediaUploader
 *  maxImages={1}` already hides the "Upload" control once an image exists (replace = remove,
 *  then add) — this is the real backend backstop, not just a UX nicety. */
export async function addVendorImage(vendorId: string, file: MediaFile) {
  await getVendorOrThrow(vendorId);
  const existingCount = await prisma.vendorImage.count({ where: { vendorId } });
  if (existingCount >= 1) {
    throw new ApiError('VALIDATION_ERROR', 'A vendor can only have one logo — remove the current one before adding a new one.');
  }
  return mediaService.addImage('vendor', vendorId, file);
}

export async function deleteVendorImage(vendorId: string, imageId: string) {
  await getVendorOrThrow(vendorId);
  return mediaService.deleteImage('vendor', vendorId, imageId);
}

export async function reorderVendorImages(vendorId: string, orderedImageIds: string[]) {
  await getVendorOrThrow(vendorId);
  return mediaService.reorderImages('vendor', vendorId, orderedImageIds);
}

export async function setVendorPrimaryImage(vendorId: string, imageId: string) {
  await getVendorOrThrow(vendorId);
  return mediaService.setPrimaryImage('vendor', vendorId, imageId);
}

export async function replaceVendorVideo(vendorId: string, file: MediaFile) {
  await getVendorOrThrow(vendorId);
  return mediaService.replaceVideo('vendor', vendorId, file);
}

export async function deleteVendorVideo(vendorId: string) {
  await getVendorOrThrow(vendorId);
  return mediaService.deleteVideo('vendor', vendorId);
}

// ─── Categories (read-only lookup for the Deal form) ─────────────────────────

/** Thin re-export — `category.service.ts` now owns all Category data logic (admin CRUD +
 *  this lookup); kept here too since `vendors.routes.ts`'s `GET /vendors/categories` is the
 *  Deal form's existing, unchanged entry point. */
export const listCategories = listActiveCategories;
