import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// ============================================================================
// 1. MULTI-PROPERTY, USERS, RBAC & AUDIT LOGS
// ============================================================================

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull().unique(),
  fullName: text('full_name').notNull(),
  role: text('role').notNull().default('FRONT_DESK_AGENT'),
  isSuperAdmin: boolean('is_super_admin').notNull().default(false),
  assignedPropertyCode: text('assigned_property_code').default('ALL'),
  isActive: boolean('is_active').notNull().default(true),
  lastLoginAt: timestamp('last_login_at').defaultNow(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const properties = pgTable('properties', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  type: text('type').notNull(),
  address: text('address').notNull(),
  city: text('city').notNull(),
  country: text('country').notNull(),
  phone: text('phone').notNull(),
  email: text('email').notNull(),
  currency: text('currency').notNull().default('USD'),
  timezone: text('timezone').notNull().default('America/New_York'),
  checkInTime: text('check_in_time').notNull().default('15:00'),
  checkOutTime: text('check_out_time').notNull().default('11:00'),
  earlyCheckInFee: numeric('early_check_in_fee', { precision: 10, scale: 2 }).notNull().default('50.00'),
  lateCheckOutFee: numeric('late_check_out_fee', { precision: 10, scale: 2 }).notNull().default('60.00'),
  vatRatePct: numeric('vat_rate_pct', { precision: 5, scale: 2 }).notNull().default('8.50'),
  cityTaxFlat: numeric('city_tax_flat', { precision: 10, scale: 2 }).notNull().default('12.00'),
  serviceChargePct: numeric('service_charge_pct', { precision: 5, scale: 2 }).notNull().default('5.00'),
  totalRooms: integer('total_rooms').notNull().default(0),
  businessDate: text('business_date').notNull().default('2026-12-25'),
  imageUrl: text('image_url'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: serial('id').primaryKey(),
    propertyCode: text('property_code'),
    actorEmail: text('actor_email').notNull(),
    actorRole: text('actor_role').notNull(),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityRef: text('entity_ref'),
    detail: text('detail').notNull(),
    metadataJson: jsonb('metadata_json'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('audit_logs_created_idx').on(t.createdAt)]
);

// ============================================================================
// 2. ROOM TYPES, ROOMS & RESERVATIONS (PMS)
// ============================================================================

export const roomTypes = pgTable(
  'room_types',
  {
    id: serial('id').primaryKey(),
    propertyCode: text('property_code')
      .notNull()
      .references(() => properties.code, { onDelete: 'cascade' }),
    code: text('code').notNull(),
    name: text('name').notNull(),
    baseRate: numeric('base_rate', { precision: 10, scale: 2 }).notNull(),
    maxAdults: integer('max_adults').notNull().default(2),
    maxChildren: integer('max_children').notNull().default(1),
    sizeSqm: integer('size_sqm').notNull().default(34),
    bedConfig: text('bed_config').notNull().default('KING'),
    amenities: text('amenities').notNull().default('Wi-Fi, Rain Shower, Minibar, Smart TV'),
  },
  (t) => [uniqueIndex('room_types_prop_code_uidx').on(t.propertyCode, t.code)]
);

export const rooms = pgTable(
  'rooms',
  {
    id: serial('id').primaryKey(),
    propertyCode: text('property_code')
      .notNull()
      .references(() => properties.code, { onDelete: 'cascade' }),
    roomTypeCode: text('room_type_code').notNull(),
    roomTypeName: text('room_type_name').notNull(),
    number: text('number').notNull(),
    floor: integer('floor').notNull(),
    wing: text('wing').notNull(),
    zone: text('zone').notNull().default('Zone A'),
    status: text('status').notNull().default('CLEAN'),
    nightlyRate: numeric('nightly_rate', { precision: 10, scale: 2 }).notNull(),
    keycardLockCode: text('keycard_lock_code'),
    outOfOrderNote: text('out_of_order_note'),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex('rooms_prop_number_uidx').on(t.propertyCode, t.number),
    index('rooms_prop_status_idx').on(t.propertyCode, t.status),
  ]
);

export const guests = pgTable(
  'guests',
  {
    id: serial('id').primaryKey(),
    guestCode: text('guest_code').notNull().unique(),
    firstName: text('first_name').notNull(),
    lastName: text('last_name').notNull(),
    email: text('email').notNull(),
    phone: text('phone').notNull(),
    nationality: text('nationality').notNull(),
    vipLevel: integer('vip_level').notNull().default(0),
    loyaltyTier: text('loyalty_tier').notNull().default('MEMBER'),
    loyaltyPoints: integer('loyalty_points').notNull().default(0),
    totalStays: integer('total_stays').notNull().default(0),
    lifetimeValue: numeric('lifetime_value', { precision: 12, scale: 2 }).notNull().default('0.00'),
    preferences: text('preferences').notNull().default('Standard setup'),
    allergies: text('allergies').notNull().default('None'),
    specialOccasion: text('special_occasion'),
    idType: text('id_type').notNull().default('PASSPORT'),
    idNumberEncrypted: text('id_number_encrypted'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('guests_tier_idx').on(t.loyaltyTier), index('guests_email_idx').on(t.email)]
);

export const reservations = pgTable(
  'reservations',
  {
    id: serial('id').primaryKey(),
    confirmationNumber: text('confirmation_number').notNull().unique(),
    propertyCode: text('property_code')
      .notNull()
      .references(() => properties.code, { onDelete: 'cascade' }),
    guestId: integer('guest_id')
      .notNull()
      .references(() => guests.id, { onDelete: 'cascade' }),
    guestName: text('guest_name').notNull(),
    roomId: integer('room_id').references(() => rooms.id, { onDelete: 'set null' }),
    roomNumber: text('room_number'),
    roomTypeName: text('room_type_name').notNull(),
    source: text('source').notNull().default('DIRECT_WEB'),
    status: text('status').notNull().default('CONFIRMED'),
    checkInDate: text('check_in_date').notNull(),
    checkOutDate: text('check_out_date').notNull(),
    nights: integer('nights').notNull(),
    adults: integer('adults').notNull().default(2),
    children: integer('children').notNull().default(0),
    nightlyRate: numeric('nightly_rate', { precision: 10, scale: 2 }).notNull(),
    subtotalAmount: numeric('subtotal_amount', { precision: 12, scale: 2 }).notNull(),
    taxAmount: numeric('tax_amount', { precision: 12, scale: 2 }).notNull().default('0.00'),
    totalAmount: numeric('total_amount', { precision: 12, scale: 2 }).notNull(),
    earlyCheckIn: boolean('early_check_in').notNull().default(false),
    lateCheckOut: boolean('late_check_out').notNull().default(false),
    idNumberEncrypted: text('id_number_encrypted'),
    eSignatureData: text('e_signature_data'),
    keycardIssued: boolean('keycard_issued').notNull().default(false),
    specialRequests: text('special_requests'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [
    index('res_prop_status_idx').on(t.propertyCode, t.status),
    index('res_dates_idx').on(t.checkInDate, t.checkOutDate),
    index('res_room_idx').on(t.roomId),
  ]
);

// ============================================================================
// 3. RATES, REVENUE MANAGEMENT & CHANNEL MANAGER
// ============================================================================

export const ratePlans = pgTable(
  'rate_plans',
  {
    id: serial('id').primaryKey(),
    propertyCode: text('property_code')
      .notNull()
      .references(() => properties.code, { onDelete: 'cascade' }),
    code: text('code').notNull(),
    name: text('name').notNull(),
    mealPlan: text('meal_plan').notNull(),
    adjustmentPct: numeric('adjustment_pct', { precision: 6, scale: 2 }).notNull().default('0.00'),
    isRefundable: boolean('is_refundable').notNull().default(true),
    minStayNights: integer('min_stay_nights').notNull().default(1),
    isActive: boolean('is_active').notNull().default(true),
  },
  (t) => [uniqueIndex('rate_plans_prop_code_uidx').on(t.propertyCode, t.code)]
);

export const pricingRules = pgTable('pricing_rules', {
  id: serial('id').primaryKey(),
  propertyCode: text('property_code').notNull(),
  name: text('name').notNull(),
  ruleType: text('rule_type').notNull(),
  adjustmentPct: numeric('adjustment_pct', { precision: 6, scale: 2 }).notNull(),
  conditionSummary: text('condition_summary').notNull(),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const promoCodes = pgTable('promo_codes', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  description: text('description').notNull(),
  discountType: text('discount_type').notNull().default('PERCENT'),
  discountValue: numeric('discount_value', { precision: 10, scale: 2 }).notNull(),
  maxUses: integer('max_uses').notNull().default(500),
  usedCount: integer('used_count').notNull().default(0),
  validTo: text('valid_to').notNull(),
  isActive: boolean('is_active').notNull().default(true),
});

export const channelSyncLogs = pgTable('channel_sync_logs', {
  id: serial('id').primaryKey(),
  propertyCode: text('property_code').notNull(),
  channel: text('channel').notNull(),
  direction: text('direction').notNull(),
  status: text('status').notNull(),
  summary: text('summary').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================================
// 4. LOYALTY & COMMUNICATIONS
// ============================================================================

export const loyaltyTransactions = pgTable('loyalty_transactions', {
  id: serial('id').primaryKey(),
  guestId: integer('guest_id')
    .notNull()
    .references(() => guests.id, { onDelete: 'cascade' }),
  txType: text('tx_type').notNull(),
  pointsDelta: integer('points_delta').notNull(),
  description: text('description').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const communicationTemplates = pgTable('communication_templates', {
  id: serial('id').primaryKey(),
  name: text('name').notNull().unique(),
  channel: text('channel').notNull(),
  triggerEvent: text('trigger_event').notNull(),
  subject: text('subject').notNull(),
  body: text('body').notNull(),
  isActive: boolean('is_active').notNull().default(true),
});

// ============================================================================
// 5. HOUSEKEEPING, LOST & FOUND, ASSETS & MAINTENANCE
// ============================================================================

export const housekeepingTasks = pgTable(
  'housekeeping_tasks',
  {
    id: serial('id').primaryKey(),
    taskCode: text('task_code').notNull().unique(),
    propertyCode: text('property_code').notNull(),
    roomId: integer('room_id').references(() => rooms.id, { onDelete: 'set null' }),
    roomNumber: text('room_number').notNull(),
    floor: integer('floor').notNull().default(1),
    taskType: text('task_type').notNull(),
    priority: text('priority').notNull().default('NORMAL'),
    status: text('status').notNull().default('PENDING'),
    assignedTo: text('assigned_to').notNull(),
    scheduledDate: text('scheduled_date').notNull(),
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('hk_prop_status_idx').on(t.propertyCode, t.status)]
);

export const lostFoundItems = pgTable('lost_found_items', {
  id: serial('id').primaryKey(),
  propertyCode: text('property_code').notNull(),
  itemTitle: text('item_title').notNull(),
  locationFound: text('location_found').notNull(),
  foundBy: text('found_by').notNull(),
  storageBin: text('storage_bin').notNull(),
  status: text('status').notNull().default('IN_STORAGE'),
  claimedBy: text('claimed_by'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const assets = pgTable('assets', {
  id: serial('id').primaryKey(),
  assetTag: text('asset_tag').notNull().unique(),
  propertyCode: text('property_code').notNull(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  location: text('location').notNull(),
  status: text('status').notNull().default('OPERATIONAL'),
  nextServiceDue: text('next_service_due').notNull(),
});

export const workOrders = pgTable(
  'work_orders',
  {
    id: serial('id').primaryKey(),
    ticketNumber: text('ticket_number').notNull().unique(),
    propertyCode: text('property_code').notNull(),
    roomNumber: text('room_number'),
    assetName: text('asset_name'),
    title: text('title').notNull(),
    priority: text('priority').notNull().default('NORMAL'),
    status: text('status').notNull().default('OPEN'),
    assignedTo: text('assigned_to').notNull(),
    estimatedCost: numeric('estimated_cost', { precision: 10, scale: 2 }).notNull().default('0.00'),
    actualCost: numeric('actual_cost', { precision: 10, scale: 2 }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('wo_prop_status_idx').on(t.propertyCode, t.status)]
);

// ============================================================================
// 6. F&B POS, KDS & BANQUETS
// ============================================================================

export const menuItems = pgTable('menu_items', {
  id: serial('id').primaryKey(),
  sku: text('sku').notNull().unique(),
  propertyCode: text('property_code').notNull().default('ALL'),
  name: text('name').notNull(),
  category: text('category').notNull(),
  price: numeric('price', { precision: 10, scale: 2 }).notNull(),
  costPrice: numeric('cost_price', { precision: 10, scale: 2 }).notNull(),
  allergens: text('allergens').notNull().default('None'),
  isVeg: boolean('is_veg').notNull().default(false),
  isAvailable: boolean('is_available').notNull().default(true),
});

export const posOrders = pgTable(
  'pos_orders',
  {
    id: serial('id').primaryKey(),
    orderNumber: text('order_number').notNull().unique(),
    propertyCode: text('property_code').notNull(),
    destination: text('destination').notNull(),
    orderType: text('order_type').notNull(),
    status: text('status').notNull().default('PENDING'),
    subtotal: numeric('subtotal', { precision: 10, scale: 2 }).notNull(),
    taxAmount: numeric('tax_amount', { precision: 10, scale: 2 }).notNull(),
    totalAmount: numeric('total_amount', { precision: 10, scale: 2 }).notNull(),
    chargeToRoom: boolean('charge_to_room').notNull().default(false),
    itemsJson: jsonb('items_json').notNull(),
    kitchenNotes: text('kitchen_notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('pos_prop_status_idx').on(t.propertyCode, t.status)]
);

export const banquetBookings = pgTable('banquet_bookings', {
  id: serial('id').primaryKey(),
  bookingNumber: text('booking_number').notNull().unique(),
  propertyCode: text('property_code').notNull(),
  hallName: text('hall_name').notNull(),
  eventName: text('event_name').notNull(),
  clientName: text('client_name').notNull(),
  eventDate: text('event_date').notNull(),
  guestsCount: integer('guests_count').notNull(),
  layout: text('layout').notNull(),
  cateringPackage: text('catering_package').notNull(),
  totalAmount: numeric('total_amount', { precision: 12, scale: 2 }).notNull(),
  status: text('status').notNull().default('CONFIRMED'),
});

// ============================================================================
// 7. INVENTORY, PROCUREMENT & VENDORS
// ============================================================================

export const inventoryItems = pgTable('inventory_items', {
  id: serial('id').primaryKey(),
  sku: text('sku').notNull().unique(),
  propertyCode: text('property_code').notNull(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  warehouse: text('warehouse').notNull(),
  unit: text('unit').notNull(),
  quantity: numeric('quantity', { precision: 12, scale: 2 }).notNull(),
  reorderLevel: numeric('reorder_level', { precision: 12, scale: 2 }).notNull(),
  unitCost: numeric('unit_cost', { precision: 10, scale: 2 }).notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const vendors = pgTable('vendors', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  contactName: text('contact_name').notNull(),
  email: text('email').notNull(),
  paymentTermsDays: integer('payment_terms_days').notNull().default(30),
  rating: numeric('rating', { precision: 3, scale: 1 }).notNull().default('4.5'),
});

export const purchaseOrders = pgTable('purchase_orders', {
  id: serial('id').primaryKey(),
  poNumber: text('po_number').notNull().unique(),
  propertyCode: text('property_code').notNull(),
  vendorName: text('vendor_name').notNull(),
  itemsSummary: text('items_summary').notNull(),
  status: text('status').notNull().default('SUBMITTED'),
  totalAmount: numeric('total_amount', { precision: 12, scale: 2 }).notNull(),
  expectedDate: text('expected_date').notNull(),
  grnMatched: boolean('grn_matched').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================================
// 8. BILLING, FOLIOS & NIGHT AUDIT
// ============================================================================

export const folios = pgTable(
  'folios',
  {
    id: serial('id').primaryKey(),
    folioNumber: text('folio_number').notNull().unique(),
    propertyCode: text('property_code').notNull(),
    reservationNumber: text('reservation_number'),
    guestName: text('guest_name').notNull(),
    status: text('status').notNull().default('OPEN'),
    totalCharges: numeric('total_charges', { precision: 12, scale: 2 }).notNull().default('0.00'),
    totalTaxes: numeric('total_taxes', { precision: 12, scale: 2 }).notNull().default('0.00'),
    totalPayments: numeric('total_payments', { precision: 12, scale: 2 }).notNull().default('0.00'),
    balanceDue: numeric('balance_due', { precision: 12, scale: 2 }).notNull().default('0.00'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('folios_prop_status_idx').on(t.propertyCode, t.status)]
);

export const folioItems = pgTable('folio_items', {
  id: serial('id').primaryKey(),
  folioId: integer('folio_id')
    .notNull()
    .references(() => folios.id, { onDelete: 'cascade' }),
  category: text('category').notNull(),
  description: text('description').notNull(),
  businessDate: text('business_date').notNull(),
  amount: numeric('amount', { precision: 10, scale: 2 }).notNull(),
  taxAmount: numeric('tax_amount', { precision: 10, scale: 2 }).notNull().default('0.00'),
  isVoided: boolean('is_voided').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const folioPayments = pgTable('folio_payments', {
  id: serial('id').primaryKey(),
  folioId: integer('folio_id')
    .notNull()
    .references(() => folios.id, { onDelete: 'cascade' }),
  method: text('method').notNull(),
  status: text('status').notNull().default('CAPTURED'),
  amount: numeric('amount', { precision: 10, scale: 2 }).notNull(),
  referenceCode: text('reference_code'),
  isRefund: boolean('is_refund').notNull().default(false),
  paidAt: timestamp('paid_at').defaultNow().notNull(),
});

export const nightAuditRuns = pgTable('night_audit_runs', {
  id: serial('id').primaryKey(),
  propertyCode: text('property_code').notNull(),
  businessDate: text('business_date').notNull(),
  status: text('status').notNull().default('COMPLETED'),
  roomsCharged: integer('rooms_charged').notNull().default(0),
  roomRevenue: numeric('room_revenue', { precision: 12, scale: 2 }).notNull().default('0.00'),
  taxRevenue: numeric('tax_revenue', { precision: 12, scale: 2 }).notNull().default('0.00'),
  fbRevenue: numeric('fb_revenue', { precision: 12, scale: 2 }).notNull().default('0.00'),
  occupancyPct: numeric('occupancy_pct', { precision: 5, scale: 2 }).notNull().default('0.00'),
  adr: numeric('adr', { precision: 10, scale: 2 }).notNull().default('0.00'),
  revpar: numeric('revpar', { precision: 10, scale: 2 }).notNull().default('0.00'),
  executedBy: text('executed_by').notNull(),
  trialBalanceJson: jsonb('trial_balance_json'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================================
// 9. HR, PAYROLL & SHIFT ROSTER
// ============================================================================

export const employees = pgTable(
  'employees',
  {
    id: serial('id').primaryKey(),
    employeeCode: text('employee_code').notNull().unique(),
    propertyCode: text('property_code').notNull(),
    department: text('department').notNull(),
    fullName: text('full_name').notNull(),
    email: text('email').notNull().unique(),
    jobTitle: text('job_title').notNull(),
    roleCode: text('role_code').notNull(),
    shiftType: text('shift_type').notNull().default('MORNING'),
    monthlySalary: numeric('monthly_salary', { precision: 10, scale: 2 }).notNull(),
    overtimeHours: numeric('overtime_hours', { precision: 5, scale: 1 }).notNull().default('0.0'),
    leaveStatus: text('leave_status').notNull().default('ACTIVE'),
    bankAccountEncrypted: text('bank_account_encrypted'),
    isActive: boolean('is_active').notNull().default(true),
  },
  (t) => [index('emp_prop_dept_idx').on(t.propertyCode, t.department)]
);
