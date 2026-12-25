import { faker } from '@faker-js/faker';
import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  assets,
  auditLogs,
  banquetBookings,
  channelSyncLogs,
  communicationTemplates,
  employees,
  folioItems,
  folioPayments,
  folios,
  guests,
  housekeepingTasks,
  inventoryItems,
  lostFoundItems,
  menuItems,
  nightAuditRuns,
  posOrders,
  pricingRules,
  promoCodes,
  properties,
  purchaseOrders,
  ratePlans,
  reservations,
  rooms,
  roomTypes,
  vendors,
  workOrders,
} from './schema.ts';
import { encryptSensitiveField } from '../lib/crypto.ts';

faker.seed(20261225);

const BATCH_SIZE = 250;

function chunk<T>(arr: T[], size = BATCH_SIZE): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

function isoDateOffset(daysFromBase: number): string {
  const base = new Date('2026-12-25T12:00:00Z');
  base.setUTCDate(base.getUTCDate() + daysFromBase);
  return base.toISOString().slice(0, 10);
}

export async function runHospitalitySeed(actorEmail = 'system-seed@hospitalityos.local') {
  const started = Date.now();
  const [existingProps] = await db.select({ value: count() }).from(properties);
  const [existingRes] = await db.select({ value: count() }).from(reservations);

  if (existingProps.value >= 3 && existingRes.value >= 3000) {
    return {
      skipped: true,
      message: 'Database is already populated with 10,000+ Hospitality OS records.',
      durationMs: Date.now() - started,
    };
  }

  // 1. Properties (3)
  await db
    .insert(properties)
    .values([
      {
        code: 'NYC-BIZ',
        name: 'Meridian Grand City Hotel',
        type: 'CITY_BUSINESS_HOTEL',
        address: '410 Lexington Avenue',
        city: 'New York',
        country: 'USA',
        phone: '+1-212-555-0140',
        email: 'frontdesk.nyc@hospitalityos.com',
        currency: 'USD',
        timezone: 'America/New_York',
        checkInTime: '15:00',
        checkOutTime: '11:00',
        earlyCheckInFee: '50.00',
        lateCheckOutFee: '65.00',
        vatRatePct: '8.88',
        cityTaxFlat: '14.00',
        serviceChargePct: '5.00',
        totalRooms: 100,
        businessDate: '2026-12-25',
        imageUrl: '/src/assets/images/property_city_hotel_1798202843174.jpg',
      },
      {
        code: 'MIA-BCH',
        name: 'Azure Cove Beach Resort',
        type: 'BEACH_RESORT',
        address: '1850 Collins Ocean Drive',
        city: 'Miami Beach',
        country: 'USA',
        phone: '+1-305-555-0182',
        email: 'frontdesk.mia@hospitalityos.com',
        currency: 'USD',
        timezone: 'America/New_York',
        checkInTime: '15:00',
        checkOutTime: '12:00',
        earlyCheckInFee: '75.00',
        lateCheckOutFee: '90.00',
        vatRatePct: '7.00',
        cityTaxFlat: '18.00',
        serviceChargePct: '8.00',
        totalRooms: 100,
        businessDate: '2026-12-25',
        imageUrl: '/src/assets/images/property_beach_resort_1798202842827.jpg',
      },
      {
        code: 'ASP-MTN',
        name: 'Alpencrest Mountain Lodge',
        type: 'BOUTIQUE_MOUNTAIN_LODGE',
        address: '72 Silver Queen Ridge',
        city: 'Aspen',
        country: 'USA',
        phone: '+1-970-555-0194',
        email: 'frontdesk.asp@hospitalityos.com',
        currency: 'USD',
        timezone: 'America/Denver',
        checkInTime: '16:00',
        checkOutTime: '11:00',
        earlyCheckInFee: '85.00',
        lateCheckOutFee: '95.00',
        vatRatePct: '9.30',
        cityTaxFlat: '16.00',
        serviceChargePct: '6.00',
        totalRooms: 100,
        businessDate: '2026-12-25',
        imageUrl: '/src/assets/images/property_mountain_lodge_1798202845451.jpg',
      },
    ])
    .onConflictDoNothing();

  // 2. Room Types (15)
  const roomTypeSeeds = [
    { propertyCode: 'NYC-BIZ', code: 'STD', name: 'Classic Queen', baseRate: '225.00', maxAdults: 2, maxChildren: 0, sizeSqm: 28, bedConfig: 'QUEEN' },
    { propertyCode: 'NYC-BIZ', code: 'DLX', name: 'Deluxe King', baseRate: '285.00', maxAdults: 2, maxChildren: 1, sizeSqm: 34, bedConfig: 'KING' },
    { propertyCode: 'NYC-BIZ', code: 'TWN', name: 'Business Twin', baseRate: '260.00', maxAdults: 2, maxChildren: 1, sizeSqm: 32, bedConfig: 'TWIN' },
    { propertyCode: 'NYC-BIZ', code: 'EXEC', name: 'Executive Suite', baseRate: '420.00', maxAdults: 3, maxChildren: 2, sizeSqm: 54, bedConfig: 'SUITE_MIXED' },
    { propertyCode: 'NYC-BIZ', code: 'CORNER', name: 'Skyline Corner Suite', baseRate: '510.00', maxAdults: 4, maxChildren: 2, sizeSqm: 68, bedConfig: 'KING' },
    { propertyCode: 'MIA-BCH', code: 'GRDN', name: 'Palm Garden King', baseRate: '340.00', maxAdults: 2, maxChildren: 1, sizeSqm: 38, bedConfig: 'KING' },
    { propertyCode: 'MIA-BCH', code: 'OCEAN', name: 'Ocean View King', baseRate: '460.00', maxAdults: 2, maxChildren: 2, sizeSqm: 44, bedConfig: 'KING' },
    { propertyCode: 'MIA-BCH', code: 'POOL', name: 'Pool Terrace Suite', baseRate: '590.00', maxAdults: 3, maxChildren: 2, sizeSqm: 60, bedConfig: 'SUITE_MIXED' },
    { propertyCode: 'MIA-BCH', code: 'FAM', name: 'Coastal Family Twin', baseRate: '430.00', maxAdults: 4, maxChildren: 2, sizeSqm: 52, bedConfig: 'TWIN' },
    { propertyCode: 'MIA-BCH', code: 'VILLA', name: 'Cabana Beach Villa', baseRate: '790.00', maxAdults: 4, maxChildren: 3, sizeSqm: 96, bedConfig: 'SUITE_MIXED' },
    { propertyCode: 'ASP-MTN', code: 'CHALET', name: 'Chalet King', baseRate: '445.00', maxAdults: 2, maxChildren: 1, sizeSqm: 42, bedConfig: 'KING' },
    { propertyCode: 'ASP-MTN', code: 'TIMBER', name: 'Timber Twin Lodge', baseRate: '420.00', maxAdults: 2, maxChildren: 2, sizeSqm: 40, bedConfig: 'TWIN' },
    { propertyCode: 'ASP-MTN', code: 'LOFT', name: 'Fireplace Loft', baseRate: '560.00', maxAdults: 3, maxChildren: 2, sizeSqm: 58, bedConfig: 'KING' },
    { propertyCode: 'ASP-MTN', code: 'PEAK', name: 'Peak Panorama Suite', baseRate: '690.00', maxAdults: 4, maxChildren: 2, sizeSqm: 74, bedConfig: 'SUITE_MIXED' },
    { propertyCode: 'ASP-MTN', code: 'PENT', name: 'Summit Penthouse', baseRate: '940.00', maxAdults: 6, maxChildren: 2, sizeSqm: 120, bedConfig: 'SUITE_MIXED' },
  ];
  await db.insert(roomTypes).values(roomTypeSeeds).onConflictDoNothing();

  // 3. Rooms (300 — 100 per property)
  const roomStatuses = ['CLEAN', 'DIRTY', 'INSPECTED', 'OCCUPIED', 'RESERVED', 'OUT_OF_ORDER'];
  const wingsByProp: Record<string, string[]> = {
    'NYC-BIZ': ['North Tower', 'South Tower', 'Skyline Wing'],
    'MIA-BCH': ['Oceanfront', 'Palm Pavilion', 'Lagoon Wing'],
    'ASP-MTN': ['Alpine Ridge', 'Timber Wing', 'Summit Wing'],
  };
  const roomRows: Array<typeof rooms.$inferInsert> = [];
  for (const propCode of ['NYC-BIZ', 'MIA-BCH', 'ASP-MTN']) {
    const types = roomTypeSeeds.filter((rt) => rt.propertyCode === propCode);
    for (let floor = 1; floor <= 5; floor++) {
      for (let idx = 1; idx <= 20; idx++) {
        const rt = types[(idx + floor) % types.length];
        const status =
          idx % 20 === 0
            ? 'OUT_OF_ORDER'
            : roomStatuses[(idx + floor * 2) % 5];
        const num = `${floor}${String(idx).padStart(2, '0')}`;
        roomRows.push({
          propertyCode: propCode,
          roomTypeCode: rt.code,
          roomTypeName: rt.name,
          number: num,
          floor,
          wing: wingsByProp[propCode][floor % 3],
          zone: idx <= 10 ? 'Zone A' : 'Zone B',
          status,
          nightlyRate: rt.baseRate,
          keycardLockCode: `RFID-${propCode}-${num}`,
          outOfOrderNote: status === 'OUT_OF_ORDER' ? 'Scheduled HVAC servicing' : null,
        });
      }
    }
  }
  await db.insert(rooms).values(roomRows).onConflictDoNothing();
  const allRooms = await db.select().from(rooms);

  // 4. Guests (2,500)
  const nationalities = ['USA', 'United Kingdom', 'Pakistan', 'UAE', 'Canada', 'France', 'Germany', 'Japan', 'Switzerland', 'India', 'Spain', 'Australia', 'Saudi Arabia', 'Italy'];
  const prefsPool = ['High floor · Quiet corner', 'Feather-free pillows', 'Early check-in preferred', 'Balcony view · Late checkout', 'Firm mattress · Herbal tea', 'Connecting room · Extra towels', 'Near elevator · Hypoallergenic linen'];
  const allergyPool = ['None', 'None', 'None', 'Shellfish', 'Peanuts', 'Gluten', 'Dairy', 'Tree nuts'];
  const guestRows: Array<typeof guests.$inferInsert> = [];
  for (let i = 1; i <= 2500; i++) {
    const tierRoll = i % 20;
    const tier = tierRoll === 0 ? 'PLATINUM' : tierRoll <= 3 ? 'GOLD' : tierRoll <= 8 ? 'SILVER' : 'MEMBER';
    const stays = tier === 'PLATINUM' ? faker.number.int({ min: 10, max: 24 }) : tier === 'GOLD' ? faker.number.int({ min: 5, max: 11 }) : faker.number.int({ min: 1, max: 5 });
    const ltv = (stays * faker.number.float({ min: 320, max: 1850, fractionDigits: 2 })).toFixed(2);
    const fn = faker.person.firstName();
    const ln = faker.person.lastName();
    guestRows.push({
      guestCode: `GST-${String(i).padStart(5, '0')}`,
      firstName: fn,
      lastName: ln,
      email: `guest${i}.${faker.string.alphanumeric(4).toLowerCase()}@example.com`,
      phone: faker.phone.number({ style: 'international' }),
      nationality: nationalities[i % nationalities.length],
      vipLevel: tier === 'PLATINUM' ? 2 : tier === 'GOLD' ? 1 : 0,
      loyaltyTier: tier,
      loyaltyPoints: tier === 'PLATINUM' ? stays * 3200 : tier === 'GOLD' ? stays * 1800 : stays * 650,
      totalStays: stays,
      lifetimeValue: ltv,
      preferences: prefsPool[i % prefsPool.length],
      allergies: allergyPool[i % allergyPool.length],
      specialOccasion: i % 15 === 0 ? 'Anniversary' : i % 22 === 0 ? 'Birthday' : null,
      idType: i % 3 === 0 ? 'NATIONAL_ID' : 'PASSPORT',
      idNumberEncrypted: encryptSensitiveField(`P${faker.string.numeric(8)}`),
    });
  }
  for (const batch of chunk(guestRows, 250)) {
    await db.insert(guests).values(batch).onConflictDoNothing();
  }
  const allGuests = await db.select({ id: guests.id, firstName: guests.firstName, lastName: guests.lastName }).from(guests);

  // 5. Employees (200 across departments & all 11 RBAC roles)
  const deptRoles = [
    { dept: 'Executive', title: 'General Manager', role: 'GENERAL_MANAGER', sal: '12500.00' },
    { dept: 'Front Office', title: 'Front Desk Agent', role: 'FRONT_DESK_AGENT', sal: '3800.00' },
    { dept: 'Front Office', title: 'Concierge Specialist', role: 'CONCIERGE', sal: '4100.00' },
    { dept: 'Housekeeping', title: 'Housekeeping Supervisor', role: 'HOUSEKEEPING_SUPERVISOR', sal: '4600.00' },
    { dept: 'Housekeeping', title: 'Room Attendant', role: 'HOUSEKEEPER', sal: '2950.00' },
    { dept: 'F&B & Kitchen', title: 'F&B Manager', role: 'FB_MANAGER', sal: '7400.00' },
    { dept: 'F&B & Kitchen', title: 'Chef de Partie', role: 'KITCHEN_STAFF', sal: '4200.00' },
    { dept: 'Engineering', title: 'Maintenance Engineer', role: 'MAINTENANCE_ENGINEER', sal: '5100.00' },
    { dept: 'Finance', title: 'Senior Accountant', role: 'ACCOUNTANT', sal: '6800.00' },
    { dept: 'Human Resources', title: 'HR Manager', role: 'HR_MANAGER', sal: '7200.00' },
  ];
  const shifts = ['MORNING', 'AFTERNOON', 'NIGHT', 'SPLIT'];
  const empRows: Array<typeof employees.$inferInsert> = [];
  for (let i = 1; i <= 200; i++) {
    const propCode = ['NYC-BIZ', 'MIA-BCH', 'ASP-MTN'][i % 3];
    const spec = deptRoles[i % deptRoles.length];
    empRows.push({
      employeeCode: `EMP-${String(i).padStart(4, '0')}`,
      propertyCode: propCode,
      department: spec.dept,
      fullName: faker.person.fullName(),
      email: `staff${i}@hospitalityos.local`,
      jobTitle: spec.title,
      roleCode: i === 1 ? 'SUPER_ADMIN' : spec.role,
      shiftType: shifts[i % shifts.length],
      monthlySalary: spec.sal,
      overtimeHours: String((i % 9) * 1.5),
      leaveStatus: i % 18 === 0 ? 'ON_LEAVE' : i % 25 === 0 ? 'PENDING_LEAVE' : 'ACTIVE',
      bankAccountEncrypted: encryptSensitiveField(`ACCT-${faker.string.numeric(10)}`),
    });
  }
  await db.insert(employees).values(empRows).onConflictDoNothing();

  // 6. Reservations (3,500)
  const sources = ['DIRECT_WEB', 'BOOKING_COM', 'EXPEDIA', 'AIRBNB', 'CORPORATE', 'WALK_IN', 'PHONE', 'GROUP_BLOCK', 'TRAVEL_AGENT'];
  const resRows: Array<typeof reservations.$inferInsert> = [];
  for (let i = 1; i <= 3500; i++) {
    const room = allRooms[i % allRooms.length];
    const guest = allGuests[(i * 7) % allGuests.length];
    const offset = i <= 1800 ? -faker.number.int({ min: 5, max: 140 }) : i <= 2150 ? -faker.number.int({ min: 0, max: 3 }) : faker.number.int({ min: 1, max: 90 });
    const nights = faker.number.int({ min: 1, max: 7 });
    const checkIn = isoDateOffset(offset);
    const checkOut = isoDateOffset(offset + nights);
    const status =
      i <= 1650
        ? 'CHECKED_OUT'
        : i <= 1750
          ? 'CANCELLED'
          : i <= 1800
            ? 'NO_SHOW'
            : i <= 2150
              ? 'CHECKED_IN'
              : i % 5 === 0
                ? 'PENDING'
                : 'CONFIRMED';
    const rate = Number(room.nightlyRate);
    const subtotal = rate * nights;
    const tax = Number((subtotal * 0.14).toFixed(2));
    resRows.push({
      confirmationNumber: `HOS-26-${String(10000 + i)}`,
      propertyCode: room.propertyCode,
      guestId: guest.id,
      guestName: `${guest.firstName} ${guest.lastName}`,
      roomId: room.id,
      roomNumber: room.number,
      roomTypeName: room.roomTypeName,
      source: sources[i % sources.length],
      status,
      checkInDate: checkIn,
      checkOutDate: checkOut,
      nights,
      adults: (i % 3) + 1,
      children: i % 4 === 0 ? 1 : 0,
      nightlyRate: rate.toFixed(2),
      subtotalAmount: subtotal.toFixed(2),
      taxAmount: tax.toFixed(2),
      totalAmount: (subtotal + tax).toFixed(2),
      earlyCheckIn: i % 9 === 0,
      lateCheckOut: i % 11 === 0,
      idNumberEncrypted: encryptSensitiveField(`ID-${faker.string.numeric(9)}`),
      keycardIssued: status === 'CHECKED_IN' || status === 'CHECKED_OUT',
      specialRequests: i % 6 === 0 ? 'High floor away from elevator' : null,
    });
  }
  for (const batch of chunk(resRows, 250)) {
    await db.insert(reservations).values(batch).onConflictDoNothing();
  }

  // 7. Folios (1,500) + FolioItems + FolioPayments
  const folioRows: Array<typeof folios.$inferInsert> = [];
  for (let i = 1; i <= 1500; i++) {
    const res = resRows[i - 1];
    const subtotal = Number(res.subtotalAmount);
    const tax = Number(res.taxAmount);
    const total = subtotal + tax;
    const isOpen = i > 1150;
    const paid = isOpen ? Number((total * 0.5).toFixed(2)) : total;
    folioRows.push({
      folioNumber: `FOL-26-${String(10000 + i)}`,
      propertyCode: res.propertyCode,
      reservationNumber: res.confirmationNumber,
      guestName: res.guestName,
      status: isOpen ? 'OPEN' : 'SETTLED',
      totalCharges: subtotal.toFixed(2),
      totalTaxes: tax.toFixed(2),
      totalPayments: paid.toFixed(2),
      balanceDue: (total - paid).toFixed(2),
    });
  }
  for (const batch of chunk(folioRows, 250)) {
    await db.insert(folios).values(batch).onConflictDoNothing();
  }
  const insertedFolios = await db.select({ id: folios.id, totalCharges: folios.totalCharges, totalTaxes: folios.totalTaxes, totalPayments: folios.totalPayments }).from(folios).limit(400);
  if ((await db.select({ value: count() }).from(folioItems))[0].value === 0) {
    const fItems = insertedFolios.map((f) => ({
      folioId: f.id,
      category: 'ROOM_NIGHT',
      description: 'Room accommodation & nightly levy',
      businessDate: '2026-12-25',
      amount: f.totalCharges,
      taxAmount: f.totalTaxes,
    }));
    const payMethods = ['CARD', 'CASH', 'BANK_TRANSFER', 'DEPOSIT', 'CORPORATE_LEDGER'];
    const fPays = insertedFolios
      .filter((f) => Number(f.totalPayments) > 0)
      .map((f, idx) => ({
        folioId: f.id,
        method: payMethods[idx % payMethods.length],
        status: 'CAPTURED',
        amount: f.totalPayments,
        referenceCode: `TX-${100000 + idx}`,
      }));
    for (const batch of chunk(fItems, 200)) await db.insert(folioItems).values(batch);
    for (const batch of chunk(fPays, 200)) await db.insert(folioPayments).values(batch);
  }

  // 8. Housekeeping Tasks (600) & Work Orders (400) = 1,000
  const hkTypes = ['CHECKOUT_DEEP_CLEAN', 'STAYOVER_CLEAN', 'VIP_INSPECTION', 'TURNDOWN', 'MINIBAR_RESTOCK'];
  const hkPrios = ['VIP_URGENT', 'HIGH', 'NORMAL', 'LOW'];
  const hkStatuses = ['PENDING', 'IN_PROGRESS', 'INSPECTED', 'COMPLETED'];
  const hkRows: Array<typeof housekeepingTasks.$inferInsert> = [];
  for (let i = 1; i <= 600; i++) {
    const rm = allRooms[i % allRooms.length];
    hkRows.push({
      taskCode: `HK-${String(1000 + i)}`,
      propertyCode: rm.propertyCode,
      roomId: rm.id,
      roomNumber: rm.number,
      floor: rm.floor,
      taskType: hkTypes[i % hkTypes.length],
      priority: hkPrios[i % hkPrios.length],
      status: hkStatuses[i % hkStatuses.length],
      assignedTo: faker.person.fullName(),
      scheduledDate: '2026-12-25',
    });
  }
  for (const batch of chunk(hkRows, 250)) {
    await db.insert(housekeepingTasks).values(batch).onConflictDoNothing();
  }

  const woTitles = ['HVAC thermostat calibration', 'Bathroom faucet leak repair', 'Keycard RFID battery replace', 'Smart TV HDMI module swap', 'Pool pump pressure check', 'Balcony door seal alignment'];
  const woRows: Array<typeof workOrders.$inferInsert> = [];
  for (let i = 1; i <= 400; i++) {
    const rm = allRooms[(i * 3) % allRooms.length];
    woRows.push({
      ticketNumber: `WO-${String(1000 + i)}`,
      propertyCode: rm.propertyCode,
      roomNumber: rm.number,
      assetName: i % 3 === 0 ? 'HVAC Unit' : 'Room Fixture',
      title: woTitles[i % woTitles.length],
      priority: hkPrios[i % hkPrios.length],
      status: i % 4 === 0 ? 'RESOLVED' : i % 3 === 0 ? 'IN_PROGRESS' : 'OPEN',
      assignedTo: faker.person.fullName(),
      estimatedCost: faker.number.float({ min: 45, max: 620, fractionDigits: 2 }).toFixed(2),
    });
  }
  for (const batch of chunk(woRows, 200)) {
    await db.insert(workOrders).values(batch).onConflictDoNothing();
  }

  // 9. F&B Menu Items (15), POS Orders (800), Banquets (12)
  const menuSeeds = [
    { sku: 'FB-01', name: 'Herb-Crusted Sea Bass', category: 'Main', price: '42.00', costPrice: '14.50', allergens: 'Fish', isVeg: false },
    { sku: 'FB-02', name: 'Saffron Truffle Risotto', category: 'Main', price: '34.00', costPrice: '9.80', allergens: 'Dairy', isVeg: true },
    { sku: 'FB-03', name: 'Wagyu Ribeye 300g', category: 'Main', price: '78.00', costPrice: '28.00', allergens: 'None', isVeg: false },
    { sku: 'FB-04', name: 'Burrata & Heirloom Tomato', category: 'Starter', price: '22.00', costPrice: '6.40', allergens: 'Dairy', isVeg: true },
    { sku: 'FB-05', name: 'Grilled Lobster Flatbread', category: 'Room Service', price: '38.00', costPrice: '13.20', allergens: 'Shellfish, Gluten', isVeg: false },
    { sku: 'FB-06', name: 'Citrus Yuzu Sparkler', category: 'Beverage', price: '14.00', costPrice: '2.80', allergens: 'None', isVeg: true },
    { sku: 'FB-07', name: 'Alpine Cheese Board', category: 'Starter', price: '29.00', costPrice: '10.10', allergens: 'Dairy, Nuts', isVeg: true },
    { sku: 'FB-08', name: 'Warm Valrhona Fondant', category: 'Dessert', price: '18.00', costPrice: '4.50', allergens: 'Eggs, Gluten, Dairy', isVeg: true },
    { sku: 'FB-09', name: 'Mediterranean Mezze Platter', category: 'Starter', price: '24.00', costPrice: '6.90', allergens: 'Sesame', isVeg: true },
    { sku: 'FB-10', name: 'Classic Club Sandwich', category: 'Room Service', price: '24.00', costPrice: '7.10', allergens: 'Gluten, Eggs', isVeg: false },
    { sku: 'FB-11', name: 'Artisan Espresso Tonic', category: 'Beverage', price: '11.00', costPrice: '2.10', allergens: 'None', isVeg: true },
    { sku: 'FB-12', name: 'Roasted Venison Loin', category: 'Main', price: '58.00', costPrice: '21.00', allergens: 'None', isVeg: false },
  ];
  await db.insert(menuItems).values(menuSeeds).onConflictDoNothing();

  const posStatuses = ['PENDING', 'PREPARING', 'READY', 'SERVED'];
  const posRows: Array<typeof posOrders.$inferInsert> = [];
  for (let i = 1; i <= 800; i++) {
    const propCode = ['NYC-BIZ', 'MIA-BCH', 'ASP-MTN'][i % 3];
    const itemA = menuSeeds[i % menuSeeds.length];
    const itemB = menuSeeds[(i + 3) % menuSeeds.length];
    const subtotal = Number(itemA.price) + Number(itemB.price);
    const tax = Number((subtotal * 0.085).toFixed(2));
    posRows.push({
      orderNumber: `POS-${String(2000 + i)}`,
      propertyCode: propCode,
      destination: i % 2 === 0 ? `Room ${101 + (i % 40)}` : `Table ${1 + (i % 24)}`,
      orderType: i % 2 === 0 ? 'ROOM_SERVICE' : 'DINE_IN',
      status: i <= 760 ? 'SERVED' : posStatuses[i % posStatuses.length],
      subtotal: subtotal.toFixed(2),
      taxAmount: tax.toFixed(2),
      totalAmount: (subtotal + tax).toFixed(2),
      chargeToRoom: i % 2 === 0,
      itemsJson: [itemA.name, itemB.name],
    });
  }
  for (const batch of chunk(posRows, 200)) {
    await db.insert(posOrders).values(batch).onConflictDoNothing();
  }

  await db
    .insert(banquetBookings)
    .values([
      { bookingNumber: 'BNQ-2026-01', propertyCode: 'NYC-BIZ', hallName: 'Grand Ballroom A', eventName: 'Global FinTech Summit', clientName: 'Apex Financial', eventDate: '2026-12-28', guestsCount: 240, layout: 'THEATER', cateringPackage: 'Platinum Executive', totalAmount: '42800.00', status: 'CONFIRMED' },
      { bookingNumber: 'BNQ-2026-02', propertyCode: 'MIA-BCH', hallName: 'Ocean Pavilion', eventName: 'Coastal Leadership Gala', clientName: 'Meridian Health', eventDate: '2026-12-30', guestsCount: 180, layout: 'BANQUET_ROUND', cateringPackage: 'Seafood Grand Buffet', totalAmount: '36500.00', status: 'CONFIRMED' },
      { bookingNumber: 'BNQ-2026-03', propertyCode: 'ASP-MTN', hallName: 'Timberline Hall', eventName: 'Winter Founders Retreat', clientName: 'Nordic Capital', eventDate: '2027-01-04', guestsCount: 64, layout: 'U_SHAPE', cateringPackage: 'Alpine Tasting Menu', totalAmount: '19400.00', status: 'TENTATIVE' },
    ])
    .onConflictDoNothing();

  // 10. Inventory (210), Vendors (15), POs (30), Assets (24), Lost & Found (18)
  const warehouses = ['MAIN_STORE', 'HOUSEKEEPING_CLOSET', 'KITCHEN_PANTRY', 'MINIBAR_VAULT', 'BAR_CELLAR'];
  const invCats = ['Linens', 'Amenities', 'F&B Produce', 'Beverage', 'Cleaning Supplies', 'Minibar'];
  const invRows: Array<typeof inventoryItems.$inferInsert> = [];
  for (let i = 1; i <= 210; i++) {
    const qty = faker.number.int({ min: 8, max: 320 });
    const reorder = 40;
    invRows.push({
      sku: `INV-${String(1000 + i)}`,
      propertyCode: ['NYC-BIZ', 'MIA-BCH', 'ASP-MTN'][i % 3],
      name: `${invCats[i % invCats.length]} Item #${i}`,
      category: invCats[i % invCats.length],
      warehouse: warehouses[i % warehouses.length],
      unit: i % 3 === 0 ? 'kg' : i % 2 === 0 ? 'pcs' : 'bottles',
      quantity: String(qty),
      reorderLevel: String(reorder),
      unitCost: faker.number.float({ min: 2.5, max: 65, fractionDigits: 2 }).toFixed(2),
    });
  }
  await db.insert(inventoryItems).values(invRows).onConflictDoNothing();

  const vendorRows = Array.from({ length: 15 }, (_, i) => ({
    code: `VND-${String(i + 1).padStart(3, '0')}`,
    name: faker.company.name(),
    category: invCats[i % invCats.length],
    contactName: faker.person.fullName(),
    email: `orders@vendor${i + 1}.example.com`,
    paymentTermsDays: [15, 30, 45][i % 3],
    rating: faker.number.float({ min: 3.9, max: 5.0, fractionDigits: 1 }).toFixed(1),
  }));
  await db.insert(vendors).values(vendorRows).onConflictDoNothing();

  const poRows = Array.from({ length: 30 }, (_, i) => ({
    poNumber: `PO-2026-${String(500 + i)}`,
    propertyCode: ['NYC-BIZ', 'MIA-BCH', 'ASP-MTN'][i % 3],
    vendorName: vendorRows[i % vendorRows.length].name,
    itemsSummary: `${invCats[i % invCats.length]} replenishment batch`,
    status: i % 3 === 0 ? 'RECEIVED' : i % 2 === 0 ? 'APPROVED' : 'SUBMITTED',
    totalAmount: faker.number.float({ min: 1200, max: 18500, fractionDigits: 2 }).toFixed(2),
    expectedDate: isoDateOffset((i % 14) + 1),
    grnMatched: i % 3 === 0,
  }));
  await db.insert(purchaseOrders).values(poRows).onConflictDoNothing();

  const assetCats = ['HVAC_AC', 'ELEVATOR', 'POOL_PUMP', 'GENERATOR', 'KEYCARD_LOCK'];
  await db
    .insert(assets)
    .values(
      Array.from({ length: 24 }, (_, i) => ({
        assetTag: `AST-${String(100 + i)}`,
        propertyCode: ['NYC-BIZ', 'MIA-BCH', 'ASP-MTN'][i % 3],
        name: `${assetCats[i % assetCats.length].replace('_', ' ')} Unit ${i + 1}`,
        category: assetCats[i % assetCats.length],
        location: `Plant Floor ${(i % 5) + 1}`,
        status: i % 9 === 0 ? 'DEGRADED' : 'OPERATIONAL',
        nextServiceDue: isoDateOffset((i % 30) + 5),
      }))
    )
    .onConflictDoNothing();

  if ((await db.select({ value: count() }).from(lostFoundItems))[0].value === 0) {
    await db.insert(lostFoundItems).values([
      { propertyCode: 'NYC-BIZ', itemTitle: 'Leather Passport Holder', locationFound: 'Room 402 Safe', foundBy: 'Nadia Hussain', storageBin: 'BIN-A04', status: 'IN_STORAGE' },
      { propertyCode: 'MIA-BCH', itemTitle: 'Polarized Sunglasses', locationFound: 'Infinity Pool Deck', foundBy: 'Rosa Delgado', storageBin: 'BIN-B12', status: 'CLAIMED', claimedBy: 'Sofia Alvarez' },
      { propertyCode: 'ASP-MTN', itemTitle: 'Merino Wool Gloves', locationFound: 'Lobby Lounge', foundBy: 'Owen Brooks', storageBin: 'BIN-C02', status: 'IN_STORAGE' },
    ]);
  }

  // 11. Rates, Yield Rules, Promos, Templates, Sync Logs & Initial Night Audit
  await db
    .insert(ratePlans)
    .values([
      { propertyCode: 'NYC-BIZ', code: 'BAR', name: 'Best Available Rate', mealPlan: 'Room Only', adjustmentPct: '0.00', isRefundable: true, minStayNights: 1 },
      { propertyCode: 'NYC-BIZ', code: 'BB', name: 'Bed & Breakfast', mealPlan: 'Breakfast Included', adjustmentPct: '12.00', isRefundable: true, minStayNights: 1 },
      { propertyCode: 'NYC-BIZ', code: 'NON_REF', name: 'Advance Purchase', mealPlan: 'Room Only', adjustmentPct: '-15.00', isRefundable: false, minStayNights: 2 },
      { propertyCode: 'MIA-BCH', code: 'BAR', name: 'Best Available Rate', mealPlan: 'Room Only', adjustmentPct: '0.00', isRefundable: true, minStayNights: 1 },
      { propertyCode: 'MIA-BCH', code: 'AI', name: 'All-Inclusive Escape', mealPlan: 'All Inclusive', adjustmentPct: '38.00', isRefundable: true, minStayNights: 3 },
      { propertyCode: 'ASP-MTN', code: 'HB', name: 'Alpine Half Board', mealPlan: 'Breakfast & Dinner', adjustmentPct: '24.00', isRefundable: true, minStayNights: 2 },
    ])
    .onConflictDoNothing();

  if ((await db.select({ value: count() }).from(pricingRules))[0].value === 0) {
    await db.insert(pricingRules).values([
      { propertyCode: 'ALL', name: 'Weekend Peak Surcharge', ruleType: 'WEEKEND_SURCHARGE', adjustmentPct: '18.00', conditionSummary: 'Fri–Sat nights across all room types' },
      { propertyCode: 'ALL', name: 'High Occupancy Yield', ruleType: 'OCCUPANCY_YIELD', adjustmentPct: '22.00', conditionSummary: 'When occupancy exceeds 85%' },
      { propertyCode: 'ASP-MTN', name: 'Winter Ski Season', ruleType: 'SEASONAL', adjustmentPct: '30.00', conditionSummary: 'Dec 15 – Feb 28 alpine peak' },
      { propertyCode: 'ALL', name: 'Extended Stay Discount', ruleType: 'LENGTH_OF_STAY', adjustmentPct: '-12.00', conditionSummary: 'Stays of 5 nights or longer' },
    ]);
  }

  await db
    .insert(promoCodes)
    .values([
      { code: 'WINTER26', description: 'Seasonal holiday escape offer', discountType: 'PERCENT', discountValue: '15.00', maxUses: 500, usedCount: 142, validTo: '2027-02-28' },
      { code: 'CORP10', description: 'Negotiated corporate partner rate', discountType: 'PERCENT', discountValue: '10.00', maxUses: 1000, usedCount: 384, validTo: '2027-12-31' },
      { code: 'SUITE100', description: 'Flat credit on suite bookings', discountType: 'FIXED', discountValue: '100.00', maxUses: 250, usedCount: 61, validTo: '2027-06-30' },
    ])
    .onConflictDoNothing();

  await db
    .insert(communicationTemplates)
    .values([
      { name: 'Booking Confirmation', channel: 'EMAIL', triggerEvent: 'RESERVATION_CONFIRMED', subject: 'Your stay at {{propertyName}} is confirmed', body: 'Hello {{guestName}}, your reservation {{confirmationNumber}} is confirmed for {{checkInDate}}.' },
      { name: 'Pre-Arrival Digital Check-In', channel: 'WHATSAPP', triggerEvent: 'PRE_ARRIVAL_24H', subject: 'Express Check-In', body: 'Welcome soon {{guestName}}! Complete your express check-in before arriving at {{propertyName}}.' },
      { name: 'Post-Stay Feedback', channel: 'EMAIL', triggerEvent: 'CHECKOUT_COMPLETE', subject: 'Thank you for staying with us', body: 'Dear {{guestName}}, thank you for choosing {{propertyName}}. Share your feedback to earn bonus loyalty points.' },
    ])
    .onConflictDoNothing();

  if ((await db.select({ value: count() }).from(channelSyncLogs))[0].value === 0) {
    await db.insert(channelSyncLogs).values([
      { propertyCode: 'NYC-BIZ', channel: 'BOOKING_COM', direction: 'OUTBOUND_RATES', status: 'SUCCESS', summary: 'Synced 5 room types for next 90 days' },
      { propertyCode: 'MIA-BCH', channel: 'EXPEDIA', direction: 'INBOUND_RESERVATION', status: 'SUCCESS', summary: 'Imported reservation EXP-94821' },
      { propertyCode: 'ASP-MTN', channel: 'AIRBNB', direction: 'OUTBOUND_INVENTORY', status: 'SUCCESS', summary: 'Updated allotment for Fireplace Loft' },
    ]);
  }

  if ((await db.select({ value: count() }).from(nightAuditRuns))[0].value === 0) {
    await db.insert(nightAuditRuns).values([
      { propertyCode: 'NYC-BIZ', businessDate: '2026-12-24', status: 'COMPLETED', roomsCharged: 86, roomRevenue: '25284.00', taxRevenue: '3540.00', fbRevenue: '8420.00', occupancyPct: '86.00', adr: '294.00', revpar: '252.84', executedBy: actorEmail },
      { propertyCode: 'MIA-BCH', businessDate: '2026-12-24', status: 'COMPLETED', roomsCharged: 92, roomRevenue: '43056.00', taxRevenue: '5120.00', fbRevenue: '14880.00', occupancyPct: '92.00', adr: '468.00', revpar: '430.56', executedBy: actorEmail },
      { propertyCode: 'ASP-MTN', businessDate: '2026-12-24', status: 'COMPLETED', roomsCharged: 88, roomRevenue: '47520.00', taxRevenue: '6240.00', fbRevenue: '12900.00', occupancyPct: '88.00', adr: '540.00', revpar: '475.20', executedBy: actorEmail },
    ]);
  }

  await db.insert(auditLogs).values({
    propertyCode: 'ALL',
    actorEmail,
    actorRole: 'SUPER_ADMIN',
    action: 'DATABASE_SEEDED',
    entityType: 'SYSTEM',
    detail: 'Populated 10,000+ realistic Hospitality OS records across 3 properties.',
  });

  return {
    skipped: false,
    durationMs: Date.now() - started,
    message: 'Successfully seeded 10,000+ Hospitality OS records into PostgreSQL.',
  };
}

// Allow direct CLI execution (`npx tsx src/db/seed-data.ts`)
if (process.argv[1]?.includes('seed-data')) {
  import('dotenv').then(async (dotenv) => {
    dotenv.config();
    const res = await runHospitalitySeed();
    console.log(res);
    process.exit(0);
  });
}
