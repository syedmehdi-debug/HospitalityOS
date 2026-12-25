export const ASSET_IMAGES = {
  cityHotel: '/src/assets/images/property_city_hotel_1798202843174.jpg',
  beachResort: '/src/assets/images/property_beach_resort_1798202842827.jpg',
  mountainLodge: '/src/assets/images/property_mountain_lodge_1798202845451.jpg',
  executiveSuite: '/src/assets/images/room_executive_suite_1798202844968.jpg',
  signatureDining: '/src/assets/images/fb_signature_dining_1798202845196.jpg',
  lobbyArch: '/src/assets/images/hospitality_lobby_arch_1798201103116.jpg',
};

export type PropertyFilter = 'ALL' | 'NYC-BIZ' | 'MIA-BCH' | 'ASP-MTN';

export interface PropertyRecord {
  code: Exclude<PropertyFilter, 'ALL'>;
  name: string;
  city: string;
  typeLabel: string;
  image: string;
  totalRooms: number;
  occupiedRooms: number;
  arrivalsToday: number;
  departuresToday: number;
  adr: number;
  revpar: number;
  trevpar: number;
  dailyRevenue: number;
  fbRevenueSharePct: number;
  avgTurnaroundMins: number;
  cancellationRatePct: number;
  generalManager: string;
  businessDate: string;
}

export const PROPERTIES: PropertyRecord[] = [
  {
    code: 'NYC-BIZ',
    name: 'Meridian Grand City Hotel',
    city: 'New York, USA',
    typeLabel: 'City Business Hotel',
    image: ASSET_IMAGES.cityHotel,
    totalRooms: 120,
    occupiedRooms: 104,
    arrivalsToday: 26,
    departuresToday: 19,
    adr: 294,
    revpar: 255,
    trevpar: 342,
    dailyRevenue: 41040,
    fbRevenueSharePct: 24.8,
    avgTurnaroundMins: 32,
    cancellationRatePct: 4.1,
    generalManager: 'Claire Bennett',
    businessDate: '2026-12-25',
  },
  {
    code: 'MIA-BCH',
    name: 'Azure Cove Beach Resort',
    city: 'Miami Beach, USA',
    typeLabel: 'Beach Resort',
    image: ASSET_IMAGES.beachResort,
    totalRooms: 100,
    occupiedRooms: 92,
    arrivalsToday: 18,
    departuresToday: 14,
    adr: 468,
    revpar: 431,
    trevpar: 586,
    dailyRevenue: 58600,
    fbRevenueSharePct: 31.2,
    avgTurnaroundMins: 41,
    cancellationRatePct: 5.4,
    generalManager: 'Mateo Morales',
    businessDate: '2026-12-25',
  },
  {
    code: 'ASP-MTN',
    name: 'Alpencrest Mountain Lodge',
    city: 'Aspen, USA',
    typeLabel: 'Boutique Mountain Lodge',
    image: ASSET_IMAGES.mountainLodge,
    totalRooms: 80,
    occupiedRooms: 71,
    arrivalsToday: 12,
    departuresToday: 9,
    adr: 540,
    revpar: 479,
    trevpar: 644,
    dailyRevenue: 51520,
    fbRevenueSharePct: 28.6,
    avgTurnaroundMins: 38,
    cancellationRatePct: 3.2,
    generalManager: 'Hannah Lindqvist',
    businessDate: '2026-12-25',
  },
];

export interface RevenuePoint {
  day: string;
  'NYC-BIZ': number;
  'MIA-BCH': number;
  'ASP-MTN': number;
  roomRev: number;
  fbRev: number;
  occupancy: number;
}

export const REVENUE_TREND: RevenuePoint[] = [
  { day: 'Dec 12', 'NYC-BIZ': 31200, 'MIA-BCH': 44100, 'ASP-MTN': 39400, roomRev: 83400, fbRev: 31300, occupancy: 78 },
  { day: 'Dec 13', 'NYC-BIZ': 34800, 'MIA-BCH': 48500, 'ASP-MTN': 42200, roomRev: 91200, fbRev: 34300, occupancy: 83 },
  { day: 'Dec 14', 'NYC-BIZ': 33100, 'MIA-BCH': 46200, 'ASP-MTN': 40800, roomRev: 87800, fbRev: 32300, occupancy: 80 },
  { day: 'Dec 15', 'NYC-BIZ': 35900, 'MIA-BCH': 49800, 'ASP-MTN': 43500, roomRev: 94100, fbRev: 35100, occupancy: 84 },
  { day: 'Dec 16', 'NYC-BIZ': 37400, 'MIA-BCH': 51300, 'ASP-MTN': 45200, roomRev: 97400, fbRev: 36500, occupancy: 86 },
  { day: 'Dec 17', 'NYC-BIZ': 36200, 'MIA-BCH': 50100, 'ASP-MTN': 44900, roomRev: 95800, fbRev: 35400, occupancy: 85 },
  { day: 'Dec 18', 'NYC-BIZ': 38500, 'MIA-BCH': 54200, 'ASP-MTN': 47800, roomRev: 102400, fbRev: 38100, occupancy: 88 },
  { day: 'Dec 19', 'NYC-BIZ': 40200, 'MIA-BCH': 57400, 'ASP-MTN': 50100, roomRev: 107200, fbRev: 40500, occupancy: 91 },
  { day: 'Dec 20', 'NYC-BIZ': 39600, 'MIA-BCH': 56900, 'ASP-MTN': 49400, roomRev: 105800, fbRev: 40100, occupancy: 90 },
  { day: 'Dec 21', 'NYC-BIZ': 37800, 'MIA-BCH': 55100, 'ASP-MTN': 48200, roomRev: 102600, fbRev: 38500, occupancy: 87 },
  { day: 'Dec 22', 'NYC-BIZ': 39100, 'MIA-BCH': 56400, 'ASP-MTN': 49900, roomRev: 106100, fbRev: 39300, occupancy: 89 },
  { day: 'Dec 23', 'NYC-BIZ': 40500, 'MIA-BCH': 57900, 'ASP-MTN': 51100, roomRev: 109400, fbRev: 40100, occupancy: 91 },
  { day: 'Dec 24', 'NYC-BIZ': 42100, 'MIA-BCH': 60200, 'ASP-MTN': 52900, roomRev: 113800, fbRev: 41400, occupancy: 93 },
  { day: 'Dec 25', 'NYC-BIZ': 41040, 'MIA-BCH': 58600, 'ASP-MTN': 51520, roomRev: 110200, fbRev: 40960, occupancy: 89 },
];

export type RoomRackStatus =
  | 'OCCUPIED'
  | 'RESERVED'
  | 'CLEAN'
  | 'INSPECTED'
  | 'DIRTY'
  | 'OUT_OF_ORDER';

export interface LiveRoom {
  id: string;
  propertyCode: Exclude<PropertyFilter, 'ALL'>;
  number: string;
  floor: number;
  wing: string;
  roomType: string;
  rate: number;
  status: RoomRackStatus;
  guestName?: string;
  checkOut?: string;
  note?: string;
}

export const INITIAL_ROOMS: LiveRoom[] = [
  { id: 'r1', propertyCode: 'NYC-BIZ', number: '401', floor: 4, wing: 'North Tower', roomType: 'Deluxe King', rate: 275, status: 'OCCUPIED', guestName: 'Tariq Mahmood', checkOut: 'Dec 27' },
  { id: 'r2', propertyCode: 'NYC-BIZ', number: '402', floor: 4, wing: 'North Tower', roomType: 'Executive Suite', rate: 420, status: 'INSPECTED', note: 'VIP Arrival 15:00' },
  { id: 'r3', propertyCode: 'NYC-BIZ', number: '403', floor: 4, wing: 'North Tower', roomType: 'Twin Business', rate: 245, status: 'DIRTY', note: 'Checkout 10:42' },
  { id: 'r4', propertyCode: 'NYC-BIZ', number: '404', floor: 4, wing: 'North Tower', roomType: 'Deluxe King', rate: 275, status: 'CLEAN' },
  { id: 'r5', propertyCode: 'NYC-BIZ', number: '501', floor: 5, wing: 'Skyline Wing', roomType: 'Executive Suite', rate: 440, status: 'OCCUPIED', guestName: 'Elena Rostova', checkOut: 'Dec 29' },
  { id: 'r6', propertyCode: 'NYC-BIZ', number: '502', floor: 5, wing: 'Skyline Wing', roomType: 'Corner Suite', rate: 495, status: 'RESERVED', guestName: 'Kenji Takahashi', checkOut: 'Dec 28' },
  { id: 'r7', propertyCode: 'NYC-BIZ', number: '503', floor: 5, wing: 'Skyline Wing', roomType: 'Deluxe King', rate: 285, status: 'OUT_OF_ORDER', note: 'HVAC valve ticket' },
  { id: 'r8', propertyCode: 'NYC-BIZ', number: '504', floor: 5, wing: 'Skyline Wing', roomType: 'Deluxe King', rate: 285, status: 'CLEAN' },
  { id: 'r9', propertyCode: 'MIA-BCH', number: '201', floor: 2, wing: 'Oceanfront', roomType: 'Ocean View King', rate: 460, status: 'OCCUPIED', guestName: 'Sofia Alvarez', checkOut: 'Dec 30' },
  { id: 'r10', propertyCode: 'MIA-BCH', number: '202', floor: 2, wing: 'Oceanfront', roomType: 'Pool Terrace Suite', rate: 620, status: 'INSPECTED', note: 'Honeymoon setup' },
  { id: 'r11', propertyCode: 'MIA-BCH', number: '203', floor: 2, wing: 'Oceanfront', roomType: 'Ocean View King', rate: 460, status: 'DIRTY', note: 'Deep clean queued' },
  { id: 'r12', propertyCode: 'MIA-BCH', number: '204', floor: 2, wing: 'Palm Pavilion', roomType: 'Cabana Villa', rate: 790, status: 'OCCUPIED', guestName: 'David Okafor', checkOut: 'Dec 28' },
  { id: 'r13', propertyCode: 'ASP-MTN', number: '301', floor: 3, wing: 'Alpine Ridge', roomType: 'Fireplace Loft', rate: 530, status: 'OCCUPIED', guestName: 'Amélie Laurent', checkOut: 'Jan 02' },
  { id: 'r14', propertyCode: 'ASP-MTN', number: '302', floor: 3, wing: 'Alpine Ridge', roomType: 'Peak Panorama Suite', rate: 690, status: 'RESERVED', guestName: 'Ayesha Siddiqui', checkOut: 'Dec 31' },
  { id: 'r15', propertyCode: 'ASP-MTN', number: '303', floor: 3, wing: 'Timber Wing', roomType: 'Chalet King', rate: 485, status: 'CLEAN' },
  { id: 'r16', propertyCode: 'ASP-MTN', number: '304', floor: 3, wing: 'Timber Wing', roomType: 'Chalet King', rate: 485, status: 'INSPECTED' },
];

export interface LiveReservation {
  confirmation: string;
  propertyCode: Exclude<PropertyFilter, 'ALL'>;
  guestName: string;
  roomNumber: string;
  roomType: string;
  source: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  amount: number;
  status: 'CHECKED_IN' | 'CONFIRMED' | 'PENDING' | 'CHECKED_OUT' | 'CANCELLED';
}

export const RESERVATIONS: LiveReservation[] = [
  { confirmation: 'HOS-26-8841', propertyCode: 'NYC-BIZ', guestName: 'Tariq Mahmood', roomNumber: '401', roomType: 'Deluxe King', source: 'Corporate', checkIn: 'Dec 23', checkOut: 'Dec 27', nights: 4, amount: 1218, status: 'CHECKED_IN' },
  { confirmation: 'HOS-26-8842', propertyCode: 'NYC-BIZ', guestName: 'Elena Rostova', roomNumber: '501', roomType: 'Executive Suite', source: 'Direct Web', checkIn: 'Dec 24', checkOut: 'Dec 29', nights: 5, amount: 2442, status: 'CHECKED_IN' },
  { confirmation: 'HOS-26-8843', propertyCode: 'NYC-BIZ', guestName: 'Kenji Takahashi', roomNumber: '502', roomType: 'Corner Suite', source: 'Booking.com', checkIn: 'Dec 25', checkOut: 'Dec 28', nights: 3, amount: 1648, status: 'CONFIRMED' },
  { confirmation: 'HOS-26-8844', propertyCode: 'MIA-BCH', guestName: 'Sofia Alvarez', roomNumber: '201', roomType: 'Ocean View King', source: 'Expedia', checkIn: 'Dec 22', checkOut: 'Dec 30', nights: 8, amount: 4085, status: 'CHECKED_IN' },
  { confirmation: 'HOS-26-8845', propertyCode: 'MIA-BCH', guestName: 'David Okafor', roomNumber: '204', roomType: 'Cabana Villa', source: 'Direct Web', checkIn: 'Dec 24', checkOut: 'Dec 28', nights: 4, amount: 3507, status: 'CHECKED_IN' },
  { confirmation: 'HOS-26-8846', propertyCode: 'MIA-BCH', guestName: 'Priya Nair', roomNumber: '202', roomType: 'Pool Terrace Suite', source: 'Travel Agent', checkIn: 'Dec 25', checkOut: 'Dec 29', nights: 4, amount: 2753, status: 'PENDING' },
  { confirmation: 'HOS-26-8847', propertyCode: 'ASP-MTN', guestName: 'Amélie Laurent', roomNumber: '301', roomType: 'Fireplace Loft', source: 'Direct Web', checkIn: 'Dec 24', checkOut: 'Jan 02', nights: 9, amount: 5295, status: 'CHECKED_IN' },
  { confirmation: 'HOS-26-8848', propertyCode: 'ASP-MTN', guestName: 'Ayesha Siddiqui', roomNumber: '302', roomType: 'Peak Panorama Suite', source: 'Airbnb', checkIn: 'Dec 25', checkOut: 'Dec 31', nights: 6, amount: 4595, status: 'CONFIRMED' },
  { confirmation: 'HOS-26-8849', propertyCode: 'NYC-BIZ', guestName: 'Marcus Chen', roomNumber: '404', roomType: 'Deluxe King', source: 'Corporate', checkIn: 'Dec 21', checkOut: 'Dec 25', nights: 4, amount: 1218, status: 'CHECKED_OUT' },
  { confirmation: 'HOS-26-8850', propertyCode: 'MIA-BCH', guestName: 'Lucas Meyer', roomNumber: '203', roomType: 'Ocean View King', source: 'Booking.com', checkIn: 'Dec 26', checkOut: 'Dec 29', nights: 3, amount: 1532, status: 'CANCELLED' },
];

export interface GuestProfile {
  id: string;
  name: string;
  email: string;
  nationality: string;
  tier: 'PLATINUM' | 'GOLD' | 'SILVER';
  points: number;
  stays: number;
  ltv: number;
  preferences: string;
  allergy: string;
}

export const GUEST_PROFILES: GuestProfile[] = [
  { id: 'g1', name: 'Elena Rostova', email: 'elena.rostova@horizon.io', nationality: 'Switzerland', tier: 'PLATINUM', points: 48200, stays: 14, ltv: 32450, preferences: 'High floor · Feather-free pillows', allergy: 'Shellfish' },
  { id: 'g2', name: 'Tariq Mahmood', email: 'tariq.m@meridian-corp.com', nationality: 'Pakistan', tier: 'GOLD', points: 24600, stays: 9, ltv: 18920, preferences: 'Quiet corner · Early check-in', allergy: 'None' },
  { id: 'g3', name: 'Amélie Laurent', email: 'a.laurent@atelier.fr', nationality: 'France', tier: 'PLATINUM', points: 54900, stays: 17, ltv: 46100, preferences: 'Fireplace suite · Sparkling water', allergy: 'Peanuts' },
  { id: 'g4', name: 'David Okafor', email: 'd.okafor@atlasventures.co', nationality: 'United Kingdom', tier: 'GOLD', points: 29150, stays: 11, ltv: 24780, preferences: 'Late checkout · Poolside cabana', allergy: 'Dairy' },
  { id: 'g5', name: 'Ayesha Siddiqui', email: 'ayesha.s@designhouse.ae', nationality: 'UAE', tier: 'PLATINUM', points: 39400, stays: 12, ltv: 29850, preferences: 'Halal menu · Scenic balcony', allergy: 'None' },
  { id: 'g6', name: 'Kenji Takahashi', email: 'k.takahashi@kaito.jp', nationality: 'Japan', tier: 'SILVER', points: 9800, stays: 4, ltv: 6840, preferences: 'Firm mattress · Green tea kit', allergy: 'Gluten' },
  { id: 'g7', name: 'Sofia Alvarez', email: 'sofia.alvarez@verbena.es', nationality: 'Spain', tier: 'GOLD', points: 21300, stays: 8, ltv: 16300, preferences: 'Ocean view · Hypoallergenic linen', allergy: 'None' },
  { id: 'g8', name: 'Priya Nair', email: 'priya.nair@solstice.in', nationality: 'India', tier: 'SILVER', points: 11200, stays: 5, ltv: 8420, preferences: 'Vegetarian dining · Connecting room', allergy: 'Tree nuts' },
];

export interface KdsOrder {
  id: string;
  orderNumber: string;
  propertyCode: Exclude<PropertyFilter, 'ALL'>;
  destination: string;
  type: 'Dine-In' | 'Room Service';
  items: string[];
  total: number;
  elapsedMins: number;
  status: 'PENDING' | 'PREPARING' | 'READY' | 'SERVED';
  chargeToRoom: boolean;
}

export const INITIAL_KDS_ORDERS: KdsOrder[] = [
  { id: 'k1', orderNumber: 'POS-4091', propertyCode: 'NYC-BIZ', destination: 'Room 501', type: 'Room Service', items: ['Herb-Crusted Sea Bass', 'Saffron Risotto', 'Chamomile Tea'], total: 96, elapsedMins: 6, status: 'PENDING', chargeToRoom: true },
  { id: 'k2', orderNumber: 'POS-4092', propertyCode: 'NYC-BIZ', destination: 'Table 08', type: 'Dine-In', items: ['Burrata & Heirloom Tomato', 'Wagyu Ribeye (Med)', 'Citrus Sparkler x2'], total: 148, elapsedMins: 14, status: 'PREPARING', chargeToRoom: false },
  { id: 'k3', orderNumber: 'POS-4093', propertyCode: 'MIA-BCH', destination: 'Room 204', type: 'Room Service', items: ['Grilled Lobster Flatbread', 'Avocado Mango Salad', 'Iced Espresso x2'], total: 112, elapsedMins: 19, status: 'READY', chargeToRoom: true },
  { id: 'k4', orderNumber: 'POS-4094', propertyCode: 'ASP-MTN', destination: 'Table 03', type: 'Dine-In', items: ['Wild Mushroom Velouté', 'Roasted Venison Loin', 'Apple Tart'], total: 134, elapsedMins: 24, status: 'SERVED', chargeToRoom: true },
  { id: 'k5', orderNumber: 'POS-4095', propertyCode: 'MIA-BCH', destination: 'Table 14', type: 'Dine-In', items: ['Tuna Crudo', 'Lemon Butter Snapper', 'Sparkling Water'], total: 88, elapsedMins: 8, status: 'PREPARING', chargeToRoom: false },
  { id: 'k6', orderNumber: 'POS-4096', propertyCode: 'ASP-MTN', destination: 'Room 301', type: 'Room Service', items: ['Alpine Cheese Board', 'Truffle Fries', 'Hot Chocolate x2'], total: 74, elapsedMins: 3, status: 'PENDING', chargeToRoom: true },
];

export interface HousekeepingItem {
  id: string;
  propertyCode: Exclude<PropertyFilter, 'ALL'>;
  room: string;
  task: string;
  assignee: string;
  priority: 'VIP Urgent' | 'High' | 'Normal';
  etaMins: number;
  status: 'PENDING' | 'IN_PROGRESS' | 'INSPECTED';
}

export const INITIAL_HK_TASKS: HousekeepingItem[] = [
  { id: 'hk1', propertyCode: 'NYC-BIZ', room: '403', task: 'Checkout Deep Clean', assignee: 'Nadia Hussain', priority: 'High', etaMins: 25, status: 'IN_PROGRESS' },
  { id: 'hk2', propertyCode: 'NYC-BIZ', room: '502', task: 'VIP Arrival Inspection', assignee: 'Samir Patel', priority: 'VIP Urgent', etaMins: 12, status: 'PENDING' },
  { id: 'hk3', propertyCode: 'MIA-BCH', room: '203', task: 'Turnover + Minibar Restock', assignee: 'Rosa Delgado', priority: 'High', etaMins: 30, status: 'PENDING' },
  { id: 'hk4', propertyCode: 'MIA-BCH', room: '202', task: 'Honeymoon Suite Setup', assignee: 'Lucia Torres', priority: 'VIP Urgent', etaMins: 0, status: 'INSPECTED' },
  { id: 'hk5', propertyCode: 'ASP-MTN', room: '302', task: 'Turndown & Fireplace Prep', assignee: 'Owen Brooks', priority: 'VIP Urgent', etaMins: 18, status: 'IN_PROGRESS' },
];
