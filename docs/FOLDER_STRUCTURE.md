# Hospitality OS — Monorepo Folder Structure

```text
hospitality-os/
├── .github/
│   └── workflows/
│       └── deploy.yml                    # CI/CD: lint, test, Prisma validate, Docker build & deploy
├── apps/
│   ├── api/                              # NestJS Backend (REST + WebSocket + BullMQ workers)
│   │   ├── src/
│   │   │   ├── main.ts                   # Bootstrap, Helmet, CORS, rate limit, WS adapter
│   │   │   ├── app.module.ts
│   │   │   ├── common/
│   │   │   │   ├── crypto/aes-gcm.service.ts        # AES-256-GCM field encryption (IDs, card tokens)
│   │   │   │   ├── guards/jwt-auth.guard.ts         # Access token verification
│   │   │   │   ├── guards/roles.guard.ts            # 11-role RBAC & property scoping
│   │   │   │   ├── interceptors/audit.interceptor.ts # Automatic AuditLog mutation capture
│   │   │   │   ├── filters/http-exception.filter.ts
│   │   │   │   └── pipes/zod-validation.pipe.ts
│   │   │   ├── modules/
│   │   │   │   ├── auth/                 # Login, refresh rotation, Super Admin bootstrap, MFA
│   │   │   │   ├── admin/                # Organizations, Properties, TaxRules, Roles, AuditLogs
│   │   │   │   ├── pms/                  # Room types, rooms, tape chart, check-in/out, upgrades
│   │   │   │   ├── revenue/              # Rate plans, dynamic yield rules, promo codes, OTA webhooks
│   │   │   │   ├── crm/                  # 360° guest profiles, loyalty ledger, comm templates
│   │   │   │   ├── housekeeping/         # Cleaning board, auto-assign, Lost & Found
│   │   │   │   ├── maintenance/          # Assets, preventive maintenance, work orders
│   │   │   │   ├── fb-pos/               # Outlets, tables, menus, modifiers, KDS WS, banquets
│   │   │   │   ├── inventory/            # Warehouses, recipes, auto-deduct, vendors, PO/GRN
│   │   │   │   ├── billing/              # Folios, split/merge, multi-tax, refunds, void approvals
│   │   │   │   ├── night-audit/          # Wizard, charge posting, Trial Balance & Flash Report
│   │   │   │   ├── hr/                   # Employees, shifts, attendance, leave, payroll
│   │   │   │   └── analytics/            # Occupancy, ADR, RevPAR, TRevPAR, CSV/PDF export
│   │   │   ├── queues/                   # BullMQ workers (OTA sync, comms, night audit, reports)
│   │   │   ├── redis/redis.module.ts     # Session, cache & Socket.IO Redis adapter
│   │   │   └── ws/events.gateway.ts      # Real-time namespaces (/frontdesk, /housekeeping, /kds)
│   │   ├── Dockerfile
│   │   └── package.json
│   └── web/                              # Next.js (App Router, TypeScript, Tailwind, shadcn/ui)
│       ├── src/
│       │   ├── app/
│       │   │   ├── (auth)/login/page.tsx
│       │   │   ├── (auth)/setup/page.tsx # One-time Super Admin claim when env secret unset
│       │   │   ├── (dashboard)/
│       │   │   │   ├── layout.tsx        # Property switcher, sidebar, topbar, dark/light toggle
│       │   │   │   ├── page.tsx          # Executive KPI Dashboard (Recharts)
│       │   │   │   ├── pms/tape-chart/page.tsx       # Drag-and-drop room rack
│       │   │   │   ├── pms/reservations/page.tsx     # TanStack Table + filters
│       │   │   │   ├── revenue/rates/page.tsx        # Dynamic pricing & OTA hooks
│       │   │   │   ├── crm/guests/page.tsx           # 360° guest CRM & loyalty
│       │   │   │   ├── housekeeping/page.tsx         # Mobile cleaning board + Lost & Found
│       │   │   │   ├── maintenance/page.tsx          # Assets, PM schedules & work orders
│       │   │   │   ├── fb/pos/page.tsx               # Restaurant & room service POS
│       │   │   │   ├── fb/kds/page.tsx               # Live Kitchen Display System
│       │   │   │   ├── fb/banquets/page.tsx          # Event hall bookings
│       │   │   │   ├── inventory/page.tsx            # Warehouses, recipes, PO & GRN
│       │   │   │   ├── billing/folios/page.tsx       # Folios, split/merge, invoices
│       │   │   │   ├── billing/night-audit/page.tsx  # Night Audit wizard
│       │   │   │   ├── hr/roster/page.tsx            # Shift schedules, leave, payroll
│       │   │   │   └── admin/page.tsx                # Properties, RBAC, tax rules, audit logs
│       │   ├── components/
│       │   │   ├── ui/                   # shadcn/ui primitives
│       │   │   ├── charts/               # Recharts KPI visualizations
│       │   │   ├── tables/               # TanStack Table wrappers
│       │   │   └── layout/               # Sidebar, Breadcrumbs, ThemeToggle, PropertySwitcher
│       │   ├── lib/
│       │   │   ├── api-client.ts         # Fetch wrapper with silent JWT refresh
│       │   │   ├── socket.ts             # Socket.IO client hooks
│       │   │   └── auth-store.ts         # Zustand in-memory auth & active property store
│       │   └── middleware.ts
│       ├── Dockerfile
│       └── package.json
├── packages/
│   ├── database/
│   │   ├── prisma/
│   │   │   ├── schema.prisma             # Canonical PostgreSQL schema (50+ models)
│   │   │   ├── migrations/
│   │   │   └── seed.ts                   # Idempotent 10,000+ record batch seeder (@faker-js/faker)
│   │   └── package.json
│   └── shared/
│       ├── src/
│       │   ├── schemas/                  # Shared Zod validators (API + Web)
│       │   ├── rbac/permissions.ts       # Role -> Permission matrix constants
│       │   ├── events/ws-events.ts       # Typed WebSocket event contracts
│       │   └── money/tax-calculator.ts   # Decimal-safe multi-tax calculator
│       └── package.json
├── infra/
│   ├── nginx/
│   │   └── nginx.conf                    # Reverse proxy, TLS, WebSocket upgrade, rate limiting
│   └── docker/
│       └── docker-compose.yml            # web + api + postgres + redis + nginx
├── docs/
│   ├── ARCHITECTURE.md
│   ├── FOLDER_STRUCTURE.md
│   └── DEPLOYMENT.md
├── .env.example
├── package.json                          # pnpm workspace root
├── pnpm-workspace.yaml
└── turbo.json
```
