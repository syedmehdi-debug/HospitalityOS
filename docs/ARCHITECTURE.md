# Hospitality OS — Enterprise Architecture Blueprint

## 1. System Topology

Hospitality OS uses a modular monorepo architecture designed for strict multi-property isolation, horizontal API scaling, and real-time operational sync across Front Desk, Housekeeping, Maintenance, and Kitchen stations.

- **Client Layer (`apps/web`)**: Next.js App Router (TypeScript), Tailwind CSS, shadcn/ui, TanStack Table for high-density grids, Recharts for executive KPIs, and Zustand for in-memory session & active-property context.
- **API & Real-Time Layer (`apps/api`)**: NestJS modular monolith (REST + Socket.IO WebSocket gateway backed by the Redis Pub/Sub adapter so multiple API replicas broadcast events seamlessly).
- **Data Layer (`packages/database`)**: PostgreSQL 16 with Prisma ORM using `Decimal(12,2)`/`Decimal(14,2)` precision for all monetary ledgers, composite indexes on `(propertyId, status, date)`, and strict foreign-key integrity.
- **Cache, Sessions & Queues**: Redis 7 powering JWT refresh revocation families, sliding-window rate limits, hot room-availability cache, and BullMQ background workers (OTA sync, email/SMS/WhatsApp dispatches, Night Audit reconciliation, PDF report rendering).
- **Edge & Deployment**: Nginx reverse proxy handling TLS termination, WebSocket `Upgrade` headers, gzip/brotli, and IP rate limiting in front of containerized services orchestrated via Docker Compose / Kubernetes / Cloud Run.

## 2. Authentication, Super Admin Credentials & RBAC

- **No Hardcoded Passwords**: Super Admin bootstrap credentials are supplied via environment variables (`SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD`, `SUPER_ADMIN_NAME`). On first launch when `SUPER_ADMIN_PASSWORD` is configured, the API hashes it with **Argon2id** (or `scrypt` in zero-native environments) and upserts the `SUPER_ADMIN` user (`isSuperAdmin: true`) atomically.
- **Preview First-Run Setup Form**: When `SUPER_ADMIN_PASSWORD` is not yet configured in environment secrets, the login UI renders a one-time **Super Admin Setup** flow (`POST /api/auth/bootstrap`) that hashes and claims the administrator password once and locks the bootstrap endpoint immediately afterward. Any configured environment secret always overrides the claimed fallback hash.
- **JWT + Refresh Token Rotation**:
  - Access JWT: 15-minute TTL, kept **strictly in React memory** (never in `localStorage`).
  - Refresh Token: 7-day opaque random token stored as a SHA-256 hash in `RefreshToken` with `familyId`. Reuse of a revoked token immediately invalidates the entire family.
  - Cookie mode (when deployed under same-site or partitioned iframe): `HttpOnly; Secure; SameSite=None; Partitioned` with origin validation.
- **11-Role RBAC Matrix**: Enforced server-side via `@RequirePermissions(...)` + `PropertyAccessGuard` checking `UserPropertyAccess` on every tenant-scoped route (except `SUPER_ADMIN`, who can switch across all properties).

## 3. Field-Level Encryption & Auditability

- **AES-256-GCM Encryption**: Sensitive guest documents (`Guest.idNumberEncrypted`, `Reservation.idNumberEncrypted`, `Guest.paymentTokenEncrypted`, `User.mfaSecretEncrypted`, `Employee.bankAccountEnc`) are encrypted server-side using a 32-byte `FIELD_ENCRYPTION_KEY` with a unique 96-bit random IV per record and authenticated tag verification (`iv:tag:ciphertext`).
- **Immutable Audit Logs**: Every state-changing action (check-in/out, rate override, folio void approval, refund, Night Audit run, RBAC change, login/logout) writes an `AuditLog` row with `beforeJson`, `afterJson`, `ipAddress`, `userAgent`, and `requestId`.

## 4. Real-Time WebSocket Namespaces

| Namespace | Event | Producer | Consumers |
| :--- | :--- | :--- | :--- |
| `/frontdesk` | `room.status.changed` | Housekeeping / Maintenance | Front Desk Tape Chart |
| `/frontdesk` | `reservation.updated` | PMS / OTA Webhook | Front Desk & GM Dashboard |
| `/housekeeping` | `task.assigned` | Auto-Assigner / Supervisor | Housekeeper Mobile Board |
| `/housekeeping` | `task.priority.vip` | Front Desk Early Arrival | Housekeeping Supervisor |
| `/kds` | `order.created` | Restaurant / Room Service POS | Kitchen Display System |
| `/kds` | `order.status.changed` | Kitchen Staff | Servers & Room Service Desk |
| `/night-audit` | `audit.step.progress` | Night Audit BullMQ Worker | Accountant & GM Wizard |

## 5. Night Audit State Machine

1. `VALIDATING`: Checks pending arrivals, pending departures, unclosed POS checks, and unbalanced folios.
2. `POSTING_CHARGES`: Inside a PostgreSQL transaction per property, posts `ROOM_NIGHT` + applicable `TaxRule` lines (`TAX_VAT`, `TAX_GST`, `CITY_TAX`, `TOURISM_LEVY`, `SERVICE_CHARGE`) for every `CHECKED_IN` reservation.
3. `RECONCILING`: Calculates Occupancy %, ADR, RevPAR, TRevPAR, F&B revenue share, Trial Balance JSON, and Manager Flash Report JSON.
4. `COMPLETED`: Advances `Property.businessDate` by +1 day and persists `DailyAnalyticsSnapshot`.

## 6. Two-Way OTA Channel Manager Hooks

- **Inbound Webhook**: `POST /api/v1/webhooks/ota/:channelCode` verifies HMAC-SHA256 signature using `OTA_WEBHOOK_SECRET`, deduplicates by `externalOtaRef`, logs to `ChannelSyncLog`, and queues reservation ingestion in BullMQ.
- **Outbound Sync**: Rate or room-inventory updates enqueue `OUTBOUND_RATES` / `OUTBOUND_INVENTORY` jobs with exponential backoff (max 5 attempts) and dead-letter visibility for admins.

## 7. 10,000+ Record Seed Plan (`packages/database/prisma/seed.ts`)

| Domain Entity | Target Count | Notes |
| :--- | ---: | :--- |
| Properties | 3 | City Business Hotel, Beach Resort, Boutique Mountain Lodge |
| Rooms & Suites | 300 | 100 per property across 5 room types, floors & statuses |
| Guest Profiles | 2,500 | Diverse nationalities, allergies, VIP tags, loyalty tiers |
| Staff / Employees | 200 | All departments & 11 RBAC roles (incl. Super Admin) |
| Reservations & Stays | 3,500 | Past, in-house, future, cancelled, no-show across all OTAs |
| Folios, Items & Payments | 1,500+ | Realistic multi-tax math & split payments matching stay dates |
| Housekeeping & Work Orders | 1,000 | Priority cleaning queues, Lost & Found, asset work orders |
| POS Orders & Line Items | 800+ | Restaurant, room service & KDS states with room charges |
| Inventory, Vendors & POs | 250+ | Multi-warehouse stock, recipes, vendors, POs & GRNs |
| **Total Seeded Records** | **10,050+** | Batched `createMany({ skipDuplicates: true })` under 30s |

## 8. Step-by-Step Delivery Plan

1. **Step 1 (Current)**: Full folder structure, complete `prisma/schema.prisma`, architecture blueprint, and Super Admin auth console preview.
2. **Step 2**: Core NestJS backend modules, Zod DTOs, JWT/RBAC guards, AES-256-GCM service, and WebSocket gateway.
3. **Step 3**: Next.js enterprise frontend pages (Executive Dashboard, Tape Chart, Guest CRM, Housekeeping, KDS/POS, Billing, Night Audit, HR).
4. **Step 4**: Complete idempotent `seed.ts` script populating 10,050+ records in under 30 seconds.
5. **Step 5**: `Dockerfile`, `docker-compose.yml`, `nginx.conf`, and `.github/workflows/deploy.yml`.
6. **Step 6**: Step-by-step local run and production cloud deployment guide (AWS / Vercel + Supabase / Railway).
