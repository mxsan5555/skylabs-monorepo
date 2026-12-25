# Proposed data model

Derived from the design frames only. The existing Prisma schema was **not** inspected: before migrating, compare with it and reuse models that already exist.

Rules: UUID primary keys; `createdAt` and `updatedAt` on mutable tables; money as integer **paise**; timestamps in UTC; soft delete (`deletedAt`) only on `User`, `SavedAddress` and `HelpArticle`. Financial, event and audit rows are never deleted.

## Identity and session

```prisma
enum RoleKey { CUSTOMER DRIVER SUPPORT ADMIN }
enum OtpChannel { MOBILE EMAIL }

model User {
  id          String     @id @default(uuid())
  name        String?
  phone       String?    @unique
  email       String?    @unique
  googleSub   String?    @unique
  appLanguage String     @default("en")
  status      String     @default("ACTIVE")
  createdAt   DateTime   @default(now())
  updatedAt   DateTime   @updatedAt
  deletedAt   DateTime?
  roles       UserRole[]
}

model UserRole {
  userId String
  role   RoleKey
  user   User    @relation(fields: [userId], references: [id])
  @@id([userId, role])
}

model OtpChallenge {
  id         String     @id @default(uuid())
  identifier String
  channel    OtpChannel
  codeHash   String
  attempts   Int        @default(0)
  expiresAt  DateTime
  usedAt     DateTime?
  createdAt  DateTime   @default(now())
  @@index([identifier, createdAt])
}

model RefreshSession {
  id        String    @id @default(uuid())
  userId    String
  tokenHash String    @unique
  familyId  String
  expiresAt DateTime
  revokedAt DateTime?
  createdAt DateTime  @default(now())
  @@index([userId])
}

model DeviceToken {
  token     String   @id
  userId    String
  platform  String
  updatedAt DateTime @updatedAt
  @@index([userId])
}

model Consent {
  id         String   @id @default(uuid())
  userId     String
  kind       String
  version    String
  acceptedAt DateTime @default(now())
}

model AuditLog {
  id        String   @id @default(uuid())
  actorId   String?
  action    String
  entity    String
  entityId  String?
  meta      Json?
  createdAt DateTime @default(now())
  @@index([entity, entityId])
}

model IdempotencyKey {
  userId    String
  key       String
  route     String
  response  Json?
  createdAt DateTime @default(now())
  @@id([userId, key, route])
}
```

## Driver

```prisma
enum ApplicationStatus { DRAFT SUBMITTED IN_REVIEW CHANGES_REQUESTED APPROVED REJECTED }
enum DocumentType { DRIVING_LICENCE POLICE_VERIFICATION AADHAAR PHOTO_ID VEHICLE_PAPERS PHOTO }
enum DocumentStatus { UPLOADED VERIFIED REJECTED SUPERSEDED }

model DriverProfile {
  userId          String    @id
  about           String?
  photoKey        String?
  languages       String[]
  experienceYears Int?
  kycStatus       String    @default("PENDING")
  online          Boolean   @default(false)
  ratingAvg       Decimal   @default(0) @db.Decimal(2, 1)
  ratingCount     Int       @default(0)
  completedTrips  Int       @default(0)
  licenceExpiry   DateTime?
  updatedAt       DateTime  @updatedAt
  @@index([kycStatus, online])
}

model DriverApplication {
  id           String            @id @default(uuid())
  userId       String            @unique
  status       ApplicationStatus @default(DRAFT)
  feePaymentId String?
  submittedAt  DateTime?
  decidedAt    DateTime?
  createdAt    DateTime          @default(now())
  updatedAt    DateTime          @updatedAt
  @@index([status, submittedAt])
}

model ApplicationSection {
  applicationId String
  key           String
  data          Json
  complete      Boolean  @default(false)
  updatedAt     DateTime @updatedAt
  @@id([applicationId, key])
}

model DriverDocument {
  id         String         @id @default(uuid())
  userId     String
  type       DocumentType
  storageKey String
  mimeType   String
  sizeBytes  Int
  status     DocumentStatus @default(UPLOADED)
  expiresOn  DateTime?
  createdAt  DateTime       @default(now())
  @@index([userId, type, status])
}

model ReviewIssue {
  id            String    @id @default(uuid())
  applicationId String
  documentType  DocumentType?
  message       String
  resolvedAt    DateTime?
  createdAt     DateTime  @default(now())
  @@index([applicationId, resolvedAt])
}

model DriverPreference {
  userId       String   @id
  instantJobs  Boolean  @default(false)
  shifts       String[]
  jobLengths   String[]
  tripWays     String[]
  vehicleTypes String[]
  stateCodes   String[]
  updatedAt    DateTime @updatedAt
}

model Vehicle {
  id           String @id @default(uuid())
  userId       String
  type         String
  transmission String?
  registration String?
  @@index([userId])
}

model BankAccount {
  id           String  @id @default(uuid())
  userId       String  @unique
  method       String
  detailsEnc   Bytes
  maskedLabel  String
  verified     Boolean @default(false)
  updatedAt    DateTime @updatedAt
}

model DriverLocation {
  userId     String   @id
  lat        Float
  lng        Float
  recordedAt DateTime
  @@index([lat, lng])
}

model DriverOnlineSession {
  id        String    @id @default(uuid())
  userId    String
  startedAt DateTime  @default(now())
  endedAt   DateTime?
  @@index([userId, startedAt])
}
```

## Booking

```prisma
enum BookingStatus { REQUESTED CONFIRMED ARRIVED IN_PROGRESS COMPLETED DECLINED EXPIRED CANCELLED }
enum OfferStatus { PENDING ACCEPTED DECLINED EXPIRED WITHDRAWN }

model SavedAddress {
  id        String    @id @default(uuid())
  userId    String
  label     String
  line      String
  lat       Float
  lng       Float
  deletedAt DateTime?
  @@index([userId])
}

model FareQuote {
  id         String   @id @default(uuid())
  customerId String
  driverId   String
  input      Json
  lines      Json
  totalPaise Int
  expiresAt  DateTime
}

model Booking {
  id            String        @id @default(uuid())
  jobNo         String        @unique
  customerId    String
  driverId      String?
  status        BookingStatus @default(REQUESTED)
  startsAt      DateTime
  pickup        Json
  drop          Json?
  jobLength     String
  tripWay       String
  vehicleType   String
  ownVehicle    Boolean
  notes         String?
  startCodeEnc  Bytes?
  startAttempts Int           @default(0)
  estimatePaise Int
  totalPaise    Int?
  distanceKm    Decimal?
  durationMin   Int?
  arrivedAt     DateTime?
  cancelReason  String?
  createdAt     DateTime      @default(now())
  updatedAt     DateTime      @updatedAt
  @@index([customerId, status, startsAt])
  @@index([driverId, status, startsAt])
}

model BookingOffer {
  id           String      @id @default(uuid())
  bookingId    String
  driverId     String
  status       OfferStatus @default(PENDING)
  earningPaise Int
  expiresAt    DateTime
  createdAt    DateTime    @default(now())
  @@unique([bookingId, driverId])
  @@index([driverId, status, expiresAt])
}

model BookingEvent {
  id        String   @id @default(uuid())
  bookingId String
  type      String
  actorId   String?
  meta      Json?
  at        DateTime @default(now())
  @@index([bookingId, at])
}

model BookingFareLine {
  id          String @id @default(uuid())
  bookingId   String
  kind        String // ESTIMATE or FINAL
  code        String
  amountPaise Int
  @@index([bookingId, kind])
}

model TripShare {
  id        String   @id @default(uuid())
  bookingId String
  tokenHash String   @unique
  expiresAt DateTime
}

model Rating {
  id         String   @id @default(uuid())
  bookingId  String   @unique
  driverId   String
  customerId String
  stars      Int
  tags       String[]
  note       String?
  createdAt  DateTime @default(now())
  @@index([driverId, createdAt])
}
```

## Money, communication and support

```prisma
enum PaymentStatus { PENDING PAID FAILED REFUNDED }

model Payment {
  id               String        @id @default(uuid())
  payerId          String
  bookingId        String?
  applicationId    String?
  kind             String        // CHARGE or REFUND
  method           String
  amountPaise      Int
  status           PaymentStatus @default(PENDING)
  gatewayOrderId   String?       @unique
  gatewayPaymentId String?       @unique
  parentId         String?
  createdAt        DateTime      @default(now())
  updatedAt        DateTime      @updatedAt
  @@index([payerId, createdAt])
  @@index([bookingId])
}

model PaymentEvent {
  id        String   @id // gateway event id, for deduplication
  paymentId String?
  type      String
  payload   Json
  createdAt DateTime @default(now())
}

model LedgerEntry {
  id          String   @id @default(uuid())
  driverId    String
  bookingId   String?
  payoutId    String?
  type        String   // TRIP, PENALTY, PAYOUT, CASH_DUE, ADJUSTMENT
  amountPaise Int      // signed
  createdAt   DateTime @default(now())
  @@index([driverId, createdAt])
  @@unique([bookingId, type])
}

model Payout {
  id          String   @id @default(uuid())
  driverId    String
  periodStart DateTime
  periodEnd   DateTime
  amountPaise Int
  status      String
  providerRef String?
  createdAt   DateTime @default(now())
  @@unique([driverId, periodStart])
}

model Notification {
  id        String    @id @default(uuid())
  userId    String
  type      String
  title     String
  target    Json?
  dedupeKey String    @unique
  readAt    DateTime?
  createdAt DateTime  @default(now())
  @@index([userId, createdAt])
}

model HelpArticle {
  slug      String    @id
  audience  String
  topic     String
  question  String
  answer    String
  deletedAt DateTime?
}

model SupportTicket {
  id        String   @id @default(uuid())
  userId    String
  bookingId String?
  topic     String
  message   String
  urgent    Boolean  @default(false)
  status    String   @default("OPEN")
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  @@index([status, createdAt])
}
```

## Relationships

```mermaid
erDiagram
  User ||--o{ UserRole : has
  User ||--o| DriverProfile : "driver data"
  User ||--o| DriverApplication : applies
  DriverApplication ||--o{ ApplicationSection : contains
  DriverApplication ||--o{ ReviewIssue : raises
  User ||--o{ DriverDocument : uploads
  User ||--o{ Booking : "customer or driver"
  Booking ||--o{ BookingOffer : "offered as"
  Booking ||--o{ BookingEvent : timeline
  Booking ||--o{ BookingFareLine : priced
  Booking ||--o{ Payment : "paid by"
  Booking ||--o| Rating : rated
  User ||--o{ LedgerEntry : earns
  Payout ||--o{ LedgerEntry : settles
```

Relations are shown as ID fields to keep the listing short; add `@relation` foreign keys for every `*Id` column when implementing. All changes are new tables if nothing exists, so migration risk depends on what the current schema already holds.
