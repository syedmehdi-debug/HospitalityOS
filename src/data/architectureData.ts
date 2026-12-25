export interface RoleMatrixRow {
  roleCode: string;
  roleName: string;
  scope: string;
  permissions: {
    admin: string;
    pms: string;
    rates: string;
    crm: string;
    housekeeping: string;
    maintenance: string;
    fbPos: string;
    inventory: string;
    billing: string;
    hr: string;
    analytics: string;
  };
}

export const RBAC_MATRIX: RoleMatrixRow[] = [
  {
    roleCode: 'SUPER_ADMIN',
    roleName: 'Super Admin',
    scope: 'All Properties',
    permissions: {
      admin: 'Full',
      pms: 'Full',
      rates: 'Full',
      crm: 'Full',
      housekeeping: 'Full',
      maintenance: 'Full',
      fbPos: 'Full',
      inventory: 'Full',
      billing: 'Full',
      hr: 'Full',
      analytics: 'Full',
    },
  },
  {
    roleCode: 'GENERAL_MANAGER',
    roleName: 'General Manager',
    scope: 'Assigned Property',
    permissions: {
      admin: 'Read',
      pms: 'Full',
      rates: 'Full',
      crm: 'Full',
      housekeeping: 'Full',
      maintenance: 'Approve',
      fbPos: 'Full',
      inventory: 'Approve',
      billing: 'Approve',
      hr: 'Approve',
      analytics: 'Full',
    },
  },
  {
    roleCode: 'FRONT_DESK_AGENT',
    roleName: 'Front Desk Agent',
    scope: 'Assigned Property',
    permissions: {
      admin: 'None',
      pms: 'Write',
      rates: 'Read',
      crm: 'Write',
      housekeeping: 'Read',
      maintenance: 'Log',
      fbPos: 'Charge',
      inventory: 'None',
      billing: 'Write',
      hr: 'Self',
      analytics: 'Read',
    },
  },
  {
    roleCode: 'HOUSEKEEPING_SUPERVISOR',
    roleName: 'Housekeeping Supervisor',
    scope: 'Assigned Property',
    permissions: {
      admin: 'None',
      pms: 'Room Status',
      rates: 'None',
      crm: 'Prefs',
      housekeeping: 'Full',
      maintenance: 'Log',
      fbPos: 'None',
      inventory: 'Request',
      billing: 'None',
      hr: 'Roster',
      analytics: 'Ops',
    },
  },
  {
    roleCode: 'HOUSEKEEPER',
    roleName: 'Housekeeper',
    scope: 'Assigned Floor/Zone',
    permissions: {
      admin: 'None',
      pms: 'None',
      rates: 'None',
      crm: 'None',
      housekeeping: 'Own Tasks',
      maintenance: 'Log',
      fbPos: 'None',
      inventory: 'None',
      billing: 'None',
      hr: 'Self',
      analytics: 'None',
    },
  },
  {
    roleCode: 'FB_MANAGER',
    roleName: 'F&B Manager',
    scope: 'Assigned Property',
    permissions: {
      admin: 'None',
      pms: 'Read',
      rates: 'None',
      crm: 'Prefs',
      housekeeping: 'None',
      maintenance: 'Log',
      fbPos: 'Full',
      inventory: 'Write',
      billing: 'Void Req',
      hr: 'Roster',
      analytics: 'F&B',
    },
  },
  {
    roleCode: 'KITCHEN_STAFF',
    roleName: 'Kitchen Staff',
    scope: 'Assigned Outlet',
    permissions: {
      admin: 'None',
      pms: 'None',
      rates: 'None',
      crm: 'Allergies',
      housekeeping: 'None',
      maintenance: 'Log',
      fbPos: 'KDS',
      inventory: 'Read',
      billing: 'None',
      hr: 'Self',
      analytics: 'None',
    },
  },
  {
    roleCode: 'CONCIERGE',
    roleName: 'Concierge',
    scope: 'Assigned Property',
    permissions: {
      admin: 'None',
      pms: 'Read',
      rates: 'Read',
      crm: 'Write',
      housekeeping: 'Request',
      maintenance: 'Log',
      fbPos: 'Reserve',
      inventory: 'None',
      billing: 'Read',
      hr: 'Self',
      analytics: 'None',
    },
  },
  {
    roleCode: 'MAINTENANCE_ENGINEER',
    roleName: 'Maintenance Engineer',
    scope: 'Assigned Property',
    permissions: {
      admin: 'None',
      pms: 'OOO Flag',
      rates: 'None',
      crm: 'None',
      housekeeping: 'Read',
      maintenance: 'Write',
      fbPos: 'None',
      inventory: 'Parts',
      billing: 'None',
      hr: 'Self',
      analytics: 'None',
    },
  },
  {
    roleCode: 'ACCOUNTANT',
    roleName: 'Accountant',
    scope: 'Assigned Property',
    permissions: {
      admin: 'Tax Read',
      pms: 'Read',
      rates: 'Read',
      crm: 'Read',
      housekeeping: 'None',
      maintenance: 'Cost',
      fbPos: 'Read',
      inventory: 'PO Match',
      billing: 'Full',
      hr: 'Payroll',
      analytics: 'Finance',
    },
  },
  {
    roleCode: 'HR_MANAGER',
    roleName: 'HR Manager',
    scope: 'Assigned Property',
    permissions: {
      admin: 'Users Read',
      pms: 'None',
      rates: 'None',
      crm: 'None',
      housekeeping: 'None',
      maintenance: 'None',
      fbPos: 'None',
      inventory: 'None',
      billing: 'None',
      hr: 'Full',
      analytics: 'Staff',
    },
  },
];

export const WEBSOCKET_EVENTS = [
  {
    namespace: '/frontdesk',
    event: 'room.status.changed',
    producer: 'Housekeeping / Maintenance',
    consumers: 'Front Desk Tape Chart',
    payload: '{ propertyId, roomId, previousStatus, nextStatus, updatedAt }',
  },
  {
    namespace: '/frontdesk',
    event: 'reservation.updated',
    producer: 'PMS / OTA Webhook Worker',
    consumers: 'Front Desk, GM Dashboard',
    payload: '{ propertyId, reservationId, status, roomId, source }',
  },
  {
    namespace: '/housekeeping',
    event: 'task.assigned',
    producer: 'Auto-Assigner / Supervisor',
    consumers: 'Housekeeper Mobile Board',
    payload: '{ taskId, roomNumber, floor, priority, assignedToId }',
  },
  {
    namespace: '/housekeeping',
    event: 'task.priority.vip',
    producer: 'Front Desk Early Arrival',
    consumers: 'Housekeeping Supervisor',
    payload: '{ taskId, roomNumber, guestTier, targetReadyAt }',
  },
  {
    namespace: '/kds',
    event: 'order.created',
    producer: 'POS / Room Service',
    consumers: 'Kitchen Display System',
    payload: '{ orderId, outletId, tableOrRoom, items[], allergies[] }',
  },
  {
    namespace: '/kds',
    event: 'order.status.changed',
    producer: 'Kitchen Staff',
    consumers: 'Servers & Room Service Desk',
    payload: '{ orderId, status: PENDING|PREPARING|READY|SERVED }',
  },
  {
    namespace: '/night-audit',
    event: 'audit.step.progress',
    producer: 'Night Audit BullMQ Worker',
    consumers: 'Accountant & GM Wizard',
    payload: '{ runId, propertyId, stage, roomsPosted, totalRooms }',
  },
];

export const REDIS_NAMESPACES = [
  {
    prefix: 'sess:rt:{familyId}',
    purpose: 'JWT refresh token rotation family & instant reuse revocation',
    ttl: '7 days',
  },
  {
    prefix: 'rl:{route}:{ip}',
    purpose: 'Sliding-window API & authentication rate limiter',
    ttl: '1–5 min',
  },
  {
    prefix: 'avail:{propertyId}:{date}',
    purpose: 'Hot room-type availability & yield pricing cache',
    ttl: '60 sec',
  },
  {
    prefix: 'bull:ota-sync',
    purpose: 'Two-way OTA rate/inventory push & inbound webhook ingestion queue',
    ttl: 'Job retention 7d',
  },
  {
    prefix: 'bull:guest-comms',
    purpose: 'Email, SMS & WhatsApp template delivery queue',
    ttl: 'Job retention 14d',
  },
  {
    prefix: 'bull:night-audit',
    purpose: 'Serialized per-property Night Audit ledger posting lock & job',
    ttl: 'Per run lock',
  },
  {
    prefix: 'socket.io',
    purpose: 'Multi-replica WebSocket Pub/Sub fan-out adapter',
    ttl: 'Ephemeral',
  },
];

export const SEED_PLAN_ROWS = [
  { entity: 'Properties', count: 3, detail: 'City Business Hotel, Beach Resort, Boutique Mountain Lodge' },
  { entity: 'Rooms & Suites', count: 300, detail: '100 per property across 5 room types, floors, wings & statuses' },
  { entity: 'Guest Profiles', count: 2500, detail: 'Diverse nationalities, allergies, VIP tags, loyalty tiers & points' },
  { entity: 'Staff / Employees', count: 200, detail: 'Departments & all 11 RBAC roles (incl. Super Admin bootstrap)' },
  { entity: 'Reservations & Stays', count: 3500, detail: 'Past, in-house, future, cancelled & no-show across OTAs' },
  { entity: 'Folios, Items & Payments', count: 1500, detail: 'Multi-tax calculations & split payments matching stay dates' },
  { entity: 'Housekeeping & Work Orders', count: 1000, detail: 'Priority cleaning queues, Lost & Found, asset work orders' },
  { entity: 'POS Orders & Line Items', count: 800, detail: 'Restaurant, room service & KDS states with room-charge links' },
  { entity: 'Inventory, Vendors & POs', count: 250, detail: 'Multi-warehouse stock, recipes, vendors, POs & GRNs' },
];

export const NIGHT_AUDIT_STAGES = [
  {
    step: '01',
    title: 'Validating',
    summary: 'Checks pending arrivals, overdue departures, open POS checks, and unbalanced folios.',
  },
  {
    step: '02',
    title: 'Posting Charges',
    summary: 'Runs an atomic DB transaction posting ROOM_NIGHT plus VAT, GST, city tax, levy, and service charge.',
  },
  {
    step: '03',
    title: 'Reconciling',
    summary: 'Generates Trial Balance JSON, Manager Flash Report, Occupancy %, ADR, RevPAR, and TRevPAR.',
  },
  {
    step: '04',
    title: 'Completed',
    summary: 'Advances Property.businessDate by one day and writes the DailyAnalyticsSnapshot row.',
  },
];

export const DELIVERY_ROADMAP = [
  {
    step: '1',
    title: 'Folder Structure, Prisma Schema & Blueprint',
    status: 'Ready for review',
    detail: 'Monorepo layout, PostgreSQL schema, RBAC matrix, Super Admin auth & docs.',
  },
  {
    step: '2',
    title: 'Core Backend API & WebSocket Gateway',
    status: 'Pending confirmation',
    detail: 'NestJS modules, Zod DTOs, JWT/RBAC guards, AES-256-GCM service & Socket.IO.',
  },
  {
    step: '3',
    title: 'Enterprise Frontend Modules',
    status: 'Pending confirmation',
    detail: 'Tape chart, reservations grid, guest CRM, housekeeping, POS/KDS, folios & HR.',
  },
  {
    step: '4',
    title: '10,000+ Record Database Seed Script',
    status: 'Pending confirmation',
    detail: 'Idempotent batched Prisma seeder using @faker-js/faker under 30 seconds.',
  },
  {
    step: '5',
    title: 'Docker, Nginx & GitHub Actions CI/CD',
    status: 'Pending confirmation',
    detail: 'Dockerfile, docker-compose.yml (app + postgres + redis), reverse proxy & pipeline.',
  },
  {
    step: '6',
    title: 'Local Run & Production Deployment Guide',
    status: 'Pending confirmation',
    detail: 'Cloud deployment steps for AWS / Vercel + Supabase / Railway.',
  },
];
